/* ==================== stealing cars, the chop shop ==================== */
// Stealing parked cars and selling them at the chop shop (desguace).
// Depends on: cars, peds, me, S, SPOTS, paradas, GARAGE_Z, CHOP_Z, carSprite (sprites), toast/showTalk/sfx*.
// Called from: 15-player.js (VK, dropStolen), 29-onfoot.js (stealCar, returnToOwn, nearestParked),
// 31-update.js (copSeesAt, HOT_MAX), 26-animals.js (makeParked), 28-save.js (parkedEntry),
// 34-input.js (openChop), 32-render.js (drawChop), 19-heat.js (dropStolen).
// VK: top-speed factor per car model (applied to max speed in 15-player.js). HOT_MAX: seconds a stolen car stays "hot".
const VK = {alm: 1, mosk: 0.9, lada: 0.92, truck: 0.78, moto: 1.1, ural: 1, cart: 0.42, love: 0.95, limo: 1.08},
  HOT_MAX = 30; /* speed factor of each model; seconds a stolen car stays "hot" */
/**
 * How long the car the player drives stays hot after a theft is seen: three times longer for a government limousine.
 * @returns {number} Seconds. Uses: me.stolen.
 */
const hotMax = () =>
  me.stolen && me.stolen.t === 'limo'
    ? HOT_MAX * 3
    : me.stolen && me.stolen.t === 'love' && !me.stolen.owned
      ? HOT_MAX * 1.6
      : HOT_MAX;
/**
 * Builds the record for a static parked car (kind "parked", or "mine" for the player's own car) from a sprite.
 * Used so that parked, left-behind and saved cars share one shape.
 * @param {number} x - world x in pixels
 * @param {number} y - world y in pixels
 * @param {number} a - heading in radians
 * @param {{L:number,W:number}} spr - car sprite (its L and W set the car size)
 * @param {Object} extra - fields merged over the defaults (model t, col, seed, fuel, brk, locked, ...)
 * @returns {Object} an entry ready to push into cars
 */
function parkedEntry(x, y, a, spr, extra) {
  return Object.assign(
    {
      kind: 'parked',
      static: true,
      x,
      y,
      a,
      vx: 0,
      vy: 0,
      L: spr.L,
      W: spr.W,
      mass: 40,
      spr,
      ctrl: {thr: 0, str: 0, hand: false},
      spec: SPEC.civ,
      pax: null,
      stuck: 0
    },
    extra
  );
}
/**
 * Scatters up to 14 parked, stealable cars on sidewalk-lined parking spots at game start.
 * Skips spots near other parked cars (110 px), bus stops (60 px), the garage (110 px) and the chop shop (90 px).
 * Model mix is about 50% almendron, 28% moskvitch, 22% lada; 30% are locked and 20% have an alarm.
 * Uses/changes: reads SPOTS, paradas, GARAGE_Z, CHOP_Z; pushes into cars
 */
function makeParked() {
  const used = cars.filter(c => c.static).map(c => ({x: c.x, y: c.y}));
  let n = 0;
  for (let t = 0; t < 600 && n < 14; t++) {
    const p = SPOTS[Math.floor(Math.random() * SPOTS.length)];
    if (
      used.some(u => Math.hypot(u.x - p.x, u.y - p.y) < 110) ||
      paradas.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 60) ||
      Math.hypot(p.x - GARAGE_Z.x, p.y - GARAGE_Z.y) < 110 ||
      Math.hypot(p.x - CHOP_Z.x, p.y - CHOP_Z.y) < 90
    )
      continue;
    const horiz = p.d[1] !== 0,
      a = horiz ? (Math.random() < 0.5 ? 0 : Math.PI) : Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
    if (
      !(horiz
        ? tileAt(p.tx - 1, p.ty) === T.SIDE && tileAt(p.tx + 1, p.ty) === T.SIDE
        : tileAt(p.tx, p.ty - 1) === T.SIDE && tileAt(p.tx, p.ty + 1) === T.SIDE)
    )
      continue;
    used.push(p);
    n++;
    // the first slots are always two motorcycles and a horse cart, so there are some to find; those and one car in six have owners
    const ty = n === 1 || n === 2 ? 'moto' : n === 3 ? 'cart' : rollModel(),
      seed = ri(1, 9999),
      col = modelColour(ty),
      rust = ri(0, 8);
    cars.push(
      parkedEntry(p.x, p.y, a, carSprite({t: ty, col, seed, rust}), {
        t: ty,
        col,
        seed,
        rust,
        fuel: ri(8, 70),
        brk: ri(0, 55),
        locked: Math.random() < 0.3 && ty !== 'moto' && ty !== 'cart',
        alarm: Math.random() < 0.2 && ty !== 'moto' && ty !== 'cart',
        owner: ty === 'moto' || ty === 'cart' || Math.random() < 0.17
      })
    );
  }
  makePalaceLimos();
}
/**
 * Parks two government limousines on the forecourt of the Palacio de la Unidad (always locked, always with an alarm).
 * Stealing one is the quick way to a limousine, and the army answers it (see updateHeat in 19-heat.js).
 * Uses/changes: reads PARKS; pushes into cars.
 */
function makePalaceLimos() {
  const pk = PARKS.find(p => p.kind === 'palace');
  if (!pk) return;
  [-6, 6].forEach((dx, k) => {
    const seed = 40 + k,
      col = '#1b1b24';
    cars.push(
      parkedEntry(
        (pk.xc + dx + 0.5) * TS,
        (pk.y0 + 10.5) * TS,
        k ? Math.PI : 0,
        carSprite({t: 'limo', col, seed, rust: 0}),
        {
          t: 'limo',
          col,
          seed,
          rust: 0,
          fuel: 90,
          brk: 0,
          locked: true,
          alarm: true,
          owner: false,
          palace: true
        }
      )
    );
  });
}
/**
 * Finds the closest parked car to a point, so the player on foot can get in.
 * @param {{x:number,y:number}} f - position to search from (the on-foot player)
 * @param {number} maxD - maximum distance in pixels
 * @returns {Object|null} the nearest car with kind "parked", or null
 * Uses/changes: reads cars
 */
function nearestParked(f, maxD) {
  let best = null,
    bd = maxD;
  for (const c of cars) {
    if (c.kind !== 'parked') continue;
    // distance from the walker to the car's body (a rectangle turned by c.a), not to its centre: a long car is reachable from
    // beside its door, however far its middle is. Reach is maxD - 12 beyond the body, and the centre distance is kept as a floor.
    const dx = f.x - c.x,
      dy = f.y - c.y,
      lx = Math.abs(dx * Math.cos(c.a) + dy * Math.sin(c.a)),
      ly = Math.abs(-dx * Math.sin(c.a) + dy * Math.cos(c.a)),
      d = Math.min(Math.hypot(dx, dy), Math.hypot(Math.max(0, lx - c.L / 2), Math.max(0, ly - c.W / 2)) + 12);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}
/**
 * Tells whether any cop car is within maxD pixels of a point with a clear line of sight to it.
 * @param {number} x - world x
 * @param {number} y - world y
 * @param {number} maxD - range in pixels
 * @param {boolean} [chaseOnly] - count only cops that are chasing, not patrolling ones
 * @returns {boolean}
 * Uses/changes: reads cars
 */
function copSeesAt(x, y, maxD, chaseOnly) {
  for (const k of cars)
    if (
      k.kind === 'cop' &&
      (!chaseOnly || k.state === 'chase') &&
      Math.hypot(k.x - x, k.y - y) < maxD &&
      clearLine(k.x, k.y, x, y)
    )
      return true;
  return false;
}
/**
 * If the player is driving a stolen car, leaves a parked copy of it (same model, colour, fuel, wear) where it stands.
 * Does nothing when driving the player's own car.
 * Uses/changes: reads me; pushes into cars
 */
function leaveCurrentVehicle() {
  /* the car the player drives now stays parked where it is */
  if (me.stolen)
    cars.push(
      parkedEntry(me.x, me.y, me.a, me.spr, {
        t: me.stolen.t,
        col: me.stolen.col,
        seed: me.stolen.seed,
        rust: me.stolen.rust || 0,
        fuel: me.fuel,
        brk: me.brk,
        locked: false,
        alarm: false,
        owned: me.stolen.owned
      })
    );
}
/**
 * Gets the player into a parked car (G key). Refuses with passengers aboard; locked cars need a second press to force.
 * Switches the player into the car, remembers or parks the previous car, starts the hot timer, and sets heat
 * depending on who saw it (cop, alarm, 2 or more nearby pedestrians).
 * @param {Object} c - parked car entry from cars
 * Uses/changes: me, cars, peds, S (myCar, wps, foot, zone, hotT, heat, shake, chopKnown)
 */
function stealCar(c) {
  if (me.pax.length) {
    toast(_t('Drop your passengers off first.'), 'warn');
    return;
  }
  if (c.locked && !c.forced) {
    c.forced = 1;
    toast(_t('Locked! Press G again to force it.{0}', c.alarm ? _t(' (It may have an alarm.)') : ''), 'warn');
    return;
  }
  const seen = !c.mine && copSeesAt(c.x, c.y, 230);
  let crowd = 0;
  for (const q of peds) if (!q.st && Math.hypot(q.x - c.x, q.y - c.y) < 100) crowd++;
  // first theft: remember the player's own car so returnToOwn() can bring it back
  if (!S.myCar) {
    const own = parkedEntry(me.x, me.y, me.a, me.spr, {kind: 'mine'});
    cars.push(own);
    S.myCar = {x: me.x, y: me.y, a: me.a, fuel: me.fuel, brk: me.brk, ent: own};
    S.wps.push({x: me.x, y: me.y, label: 'Your almendrón'});
  } else leaveCurrentVehicle();
  me.stolen = {t: c.t, col: c.col, seed: c.seed, rust: c.rust || 0, owned: c.owned};
  me.x = c.x;
  me.y = c.y;
  me.a = c.a;
  me.vx = me.vy = 0;
  me.fuel = c.fuel;
  me.brk = c.brk;
  me.stall = null;
  cars.splice(cars.indexOf(c), 1);
  S.foot = null;
  S.zone = null;
  refreshSprite();
  sfxBoard();
  if (VCAP[c.t]) toast(_t('Taken: {0} · seats: {1}', modelName(c.t), capacity()), 'good');
  S.hotT = c.mine ? 0 : hotMax();
  if (c.t === 'limo' && !c.mine) {
    S.heat = Math.max(S.heat, 3);
    toast(_t('Government plates! The army will come for this one.'), 'warn');
  }
  if (c.t === 'love' && !c.mine)
    toast(_t("The love wagon turns every head, the cops' too. Honk [H] for the fans, and look for newlyweds."), 'good');
  if (c.jack) {
    // the carjack message is shown by carjack()
  } else if (c.mine) {
    toast(_t('Back behind the wheel of {0}.', modelName(c.t)), 'good');
  } else if (seen) {
    S.heat = Math.max(S.heat, 2);
    toast(_t('A cop saw you take that car!'), 'warn');
  } else if (c.locked && c.alarm) {
    S.heat = Math.max(S.heat, 0.5);
    toast(_t('The alarm goes off! Get away from here.'), 'warn');
    S.shake = Math.min(6, S.shake + 2);
  } else if (crowd >= 2) {
    S.heat = Math.max(S.heat, 0.5);
    toast(_t('Someone shouts: ¡Ladrón! ¡Se llevan el carro!'), 'warn');
  } else
    toast(
      _t('You hot-wired it. Hide it (parking in a park cools it fastest) until the heat on this car fades.'),
      'good'
    );
  if (!S.chopKnown) {
    S.chopKnown = true;
    S.wps.push({x: CHOP_Z.x, y: CHOP_Z.y, label: 'Desguace (chop shop)'});
    setTimeout(
      () =>
        toast(_t('A neighbour whispers about a desguace that takes cars, no questions. It is on your map.'), 'good'),
      2500
    );
  }
}
/**
 * Switches the player back from a stolen car to their own almendron (S.myCar). The stolen car is left parked.
 * Uses/changes: me, cars, S (myCar, foot, zone, hotT, wps)
 */
function returnToOwn() {
  const o = S.myCar;
  if (!o) return;
  leaveCurrentVehicle();
  const k = cars.indexOf(o.ent);
  if (k >= 0) cars.splice(k, 1);
  me.stolen = null;
  me.x = o.x;
  me.y = o.y;
  me.a = o.a;
  me.vx = me.vy = 0;
  me.fuel = o.fuel;
  me.brk = o.brk;
  me.stall = null;
  S.myCar = null;
  S.foot = null;
  S.zone = null;
  S.hotT = 0;
  S.wps = S.wps.filter(w => w.label !== 'Your almendrón');
  refreshSprite();
  sfxBoard();
  toast(_t('Back in your almendrón.'));
}
/**
 * Removes the borrowed car and the stored own car after arrest or sinking. The player restarts from the garage (see jailEnd).
 * Uses/changes: me.stolen, cars, S (myCar, hotT, wps)
 */
function dropStolen() {
  /* arrested or sunk: the borrowed car is gone, you start from the garage again */
  if (!me.stolen) return;
  const o = S.myCar;
  if (o) {
    const k = cars.indexOf(o.ent);
    if (k >= 0) cars.splice(k, 1);
  }
  me.stolen = null;
  S.myCar = null;
  S.hotT = 0;
  S.wps = S.wps.filter(w => w.label !== 'Your almendrón');
  refreshSprite();
}
/**
 * Price the chop shop offers for the stolen car being driven.
 * Base price by model, reduced by engine wear (me.brk), and 30% less while the car is still hot.
 * @returns {number} dollars, rounded
 * Uses/changes: reads me, S.hotT
 */
const chopValue = () => {
  const base =
    {alm: 260, mosk: 190, lada: 170, truck: 340, moto: 90, ural: 140, cart: 70, love: 520, limo: 900}[me.stolen.t] ||
    180;
  return Math.round(base * (1 - me.brk / 160) * (S.hotT > 0 ? 0.7 : 1));
};
/**
 * Opens the chop shop dialog. With no stolen car it only shows a refusal. Otherwise offers: sell, strip for parts (60% of price plus 2 duct tape), or re-plate and repaint for $60 (only while hot, clears the hot timer).
 * Uses/changes: S.money, S.hotT, me.stolen
 */
function openChop() {
  if (!me.stolen || me.stolen.owned) {
    showTalk(_t('Desguace "El Tornillo"'), _t('"Aquí solo compramos carros que no son tuyos, hermano."'), [
      {label: 'Leave'}
    ]);
    return;
  }
  const v = chopValue(),
    parts = Math.round(v * 0.6);
  showTalk(
    _t('Desguace "El Tornillo"'),
    _t(
      '"¿Qué traes, hermano? Sin preguntas… casi."<br>Offer for the car: <b style="color:var(--yel)">${0}</b>{1}',
      v,
      S.hotT > 0 ? _t(' <i>(it is hot, so they pay less)</i>') : ''
    ),
    [
      {label: _t('Sell it ${0}', v), fn: () => chopSell(v, 0)},
      {label: _t('Strip it for parts ${0} + 2 duct tape', parts), fn: () => chopSell(parts, 2)},
      {
        label: 'Re-plate and repaint $60 (keep the car)',
        dis: S.money < 60 || S.hotT <= 0,
        fn: () => {
          S.money -= 60;
          me.stolen.col = pick(ALMC);
          S.hotT = 0;
          refreshSprite();
          sfxCash();
          toast(_t('New plates, new paint. Nobody is looking for this car now.'), 'good');
        }
      },
      {label: 'Leave'}
    ]
  );
}
/**
 * Completes a chop shop deal: pays, adds duct tape (max 6), removes the stolen car, and puts the player on foot beside the shop with the own car marked on the map.
 * @param {number} amt - dollars paid
 * @param {number} tape - duct tape rolls received
 * Uses/changes: me, cars, S (money, myCar, hotT, wps, foot, cam)
 */
function chopSell(amt, tape) {
  S.money += amt;
  me.tape = Math.min(6, me.tape + tape);
  sfxCash();
  const o = S.myCar;
  me.stolen = null;
  S.hotT = 0;
  if (o) {
    const k = cars.indexOf(o.ent);
    if (k >= 0) cars.splice(k, 1);
    me.x = o.x;
    me.y = o.y;
    me.a = o.a;
    me.fuel = o.fuel;
    me.brk = o.brk;
    S.myCar = null;
    S.wps = S.wps.filter(w => w.label !== 'Your almendrón');
  }
  me.vx = me.vy = 0;
  refreshSprite();
  S.wps.push({x: me.x, y: me.y, label: 'Your almendrón'});
  S.foot = {x: CHOP_Z.x + (CHOP_Z.x < WPX / 2 ? 26 : -26), y: CHOP_Z.y, ph: 0, mv: 0, stun: 0, face: 1};
  S.cam.x = S.foot.x;
  S.cam.y = S.foot.y;
  toast(_t('Sold. +${0}. Your almendrón is marked on the map; walk back to it.', amt), 'good');
}
/**
 * Draws the pulsing orange outline round the chop shop yard once the player has learned of it (the yard is in the pre-rendered map).
 * Uses/changes: reads CX, CY (camera), VW, VH, S.chopKnown, S.anim; draws to ctx
 */
function drawChop() {
  // The yard itself is part of the pre-rendered map (see the 'chop' block in 10-world-prerender.js); only the pulsing outline
  // that shows the player has learned of it is drawn here.
  if (!S.chopKnown) return;
  const sx = Math.round(CHOP_Z.x - CX),
    sy = Math.round(CHOP_Z.y - CY);
  if (sx < -70 || sx > VW + 70 || sy < -50 || sy > VH + 50) return;
  ctx.strokeStyle = '#ff9f1c';
  ctx.globalAlpha = 0.55 + 0.3 * Math.sin(S.anim * 4);
  ctx.strokeRect(sx - 49.5, sy - 33.5, 99, 67);
  ctx.globalAlpha = 1;
}
