/* ==================== stealing cars, the chop shop ==================== */
const VK = {alm: 1, mosk: 0.9, lada: 0.92},
  HOT_MAX = 45; /* speed factor of each model; seconds a stolen car stays "hot" */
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
    const r = Math.random(),
      ty = r < 0.5 ? 'alm' : r < 0.78 ? 'mosk' : 'lada',
      seed = ri(1, 9999),
      col = ty === 'lada' ? pick(LADAC) : pick(ALMC),
      rust = ri(0, 8);
    cars.push(
      parkedEntry(p.x, p.y, a, carSprite({t: ty, col, seed, rust}), {
        t: ty,
        col,
        seed,
        rust,
        fuel: ri(8, 70),
        brk: ri(0, 55),
        locked: Math.random() < 0.3,
        alarm: Math.random() < 0.2
      })
    );
  }
}
function nearestParked(f, maxD) {
  let best = null,
    bd = maxD;
  for (const c of cars) {
    if (c.kind !== 'parked') continue;
    const d = Math.hypot(c.x - f.x, c.y - f.y);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}
function copSeesAt(x, y, maxD) {
  for (const k of cars)
    if (k.kind === 'cop' && Math.hypot(k.x - x, k.y - y) < maxD && clearLine(k.x, k.y, x, y)) return true;
  return false;
}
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
        alarm: false
      })
    );
}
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
  const seen = copSeesAt(c.x, c.y, 230);
  let crowd = 0;
  for (const q of peds) if (!q.st && Math.hypot(q.x - c.x, q.y - c.y) < 100) crowd++;
  if (!S.myCar) {
    const own = parkedEntry(me.x, me.y, me.a, me.spr, {kind: 'mine'});
    cars.push(own);
    S.myCar = {x: me.x, y: me.y, a: me.a, fuel: me.fuel, brk: me.brk, ent: own};
    S.wps.push({x: me.x, y: me.y, label: 'Your almendrón'});
  } else leaveCurrentVehicle();
  me.stolen = {t: c.t, col: c.col, seed: c.seed, rust: c.rust || 0};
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
  S.hotT = HOT_MAX;
  if (seen) {
    S.heat = Math.max(S.heat, 2);
    toast(_t('A cop saw you take that car!'), 'warn');
  } else if (c.locked && c.alarm) {
    S.heat = Math.max(S.heat, 0.5);
    toast(_t('The alarm goes off! Get away from here.'), 'warn');
    S.shake = Math.min(6, S.shake + 2);
  } else if (crowd >= 2) {
    S.heat = Math.max(S.heat, 0.5);
    toast(_t('Someone shouts: ¡Ladrón! ¡Se llevan el carro!'), 'warn');
  } else toast(_t('You hot-wired it. Stay out of sight until the heat on this car fades.'), 'good');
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
const chopValue = () => {
  const base = {alm: 260, mosk: 190, lada: 170}[me.stolen.t] || 180;
  return Math.round(base * (1 - me.brk / 160) * (S.hotT > 0 ? 0.7 : 1));
};
function openChop() {
  if (!me.stolen) {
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
function drawChop() {
  const sx = Math.round(CHOP_Z.x - CX),
    sy = Math.round(CHOP_Z.y - CY);
  if (sx < -50 || sx > VW + 50 || sy < -40 || sy > VH + 40) return;
  ctx.fillStyle = 'rgba(30,22,28,.55)';
  ctx.fillRect(sx - 24, sy - 15, 48, 30);
  ctx.strokeStyle = '#8a8a8a';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx - 24.5, sy - 15.5, 49, 31);
  ctx.fillStyle = '#6b5a4e';
  ctx.fillRect(sx - 18, sy - 8, 14, 7);
  ctx.fillRect(sx + 4, sy + 2, 13, 7);
  ctx.fillStyle = '#4a3f38';
  ctx.fillRect(sx - 14, sy + 4, 8, 4);
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000';
  ctx.fillText('DESGUACE', sx + 1, sy - 18);
  ctx.fillStyle = '#ffb347';
  ctx.fillText('DESGUACE', sx, sy - 19);
  if (S.chopKnown) {
    ctx.strokeStyle = '#ff9f1c';
    ctx.globalAlpha = 0.55 + 0.3 * Math.sin(S.anim * 4);
    ctx.strokeRect(sx - 28.5, sy - 19.5, 57, 39);
    ctx.globalAlpha = 1;
  }
}
