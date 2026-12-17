/* ==================== on foot ==================== */
const ACT = () => S.foot || me;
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
function toggleFoot() {
  if (S.mode !== 'play') return;
  if (S.foot) {
    if (Math.hypot(me.x - S.foot.x, me.y - S.foot.y) <= 32) {
      S.foot = null;
      S.zone = null;
      sfxBoard();
      toast(me.stolen ? 'Back in the stolen car.' : 'Back in the almendrón.');
      return;
    }
    if (S.myCar && Math.hypot(S.myCar.ent.x - S.foot.x, S.myCar.ent.y - S.foot.y) <= 34) {
      returnToOwn();
      return;
    }
    const pc = nearestParked(S.foot, 34);
    if (pc) {
      stealCar(pc);
      return;
    }
    toast(_t('Your car is too far. Walk back to it.'), 'warn');
    return;
  }
  if (Math.hypot(me.vx, me.vy) > 45) {
    toast(_t('Stop the car first!'), 'warn');
    return;
  }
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
      const sp = K.run ? 95 : 58,
        nx = f.x + dx * sp * dt,
        ny = f.y + dy * sp * dt;
      if (walkOk(nx, f.y)) f.x = nx;
      if (walkOk(f.x, ny)) f.y = ny;
      f.ph += dt * (K.run ? 9 : 6);
      if (dx) f.face = dx > 0 ? 1 : -1;
    }
  }
  if (f.kx) {
    const nx = f.x + f.kx * dt,
      ny = f.y + f.ky * dt;
    if (walkOk(nx, f.y)) f.x = nx;
    if (walkOk(f.x, ny)) f.y = ny;
    f.kx *= 0.9;
    f.ky *= 0.9;
    if (Math.abs(f.kx) < 4) f.kx = f.ky = 0;
  }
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
