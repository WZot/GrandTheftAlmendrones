/* ==================== the army's Mi-8 ==================== */
/*
 * A Soviet Mi-8 of the Revolutionary Army, painted olive. The police have no helicopters, but the army has a few, and when the army
 * is called out (a stolen government limousine, or heat 4 and more: S.milOn from updateHeat) one comes to look for the player.
 * Fuel is short in the Special Period, so it stays for about 70 seconds and then goes home, and it will not come back for two minutes.
 * While it sees the player it tells every cop where they are (the cops do not lose the trail, the heat does not cool). It cannot see
 * under cover: in a garage, the chop shop yard or the yard of an owned home (tiles T.GARAGE). At night it has a searchlight.
 * Depends on: S, me, ACT, cars, tileAt, T, TS, toast, bulletin, sfx helpers. Used by 31-update.js, 14-ai-cars.js, 19-heat.js and 32-render.js.
 */
/**
 * Flies the helicopter: arrives, hovers over the player, tells the cops what it sees, and leaves when its fuel is out or the army
 * is called off. Called every frame from update(). Uses/changes: S.heli, S.heliSees, S.heliCd.
 * @param {number} dt Seconds.
 */
function updateHeli(dt) {
  S.heliCd = Math.max(0, (S.heliCd || 0) - dt);
  let h = S.heli;
  // the army hunts the player (heat 4 or a hot limousine), or a palace defector is on board
  const hunt = S.milOn || me.pax.some(p => p.job === 'defector');
  if (!h) {
    S.heliSees = false;
    if (!hunt || S.heliCd > 0 || S.mode !== 'play') return;
    const a = Math.random() * 6.28,
      A = ACT();
    h = S.heli = {
      x: A.x + Math.cos(a) * 900,
      y: A.y + Math.sin(a) * 900,
      vx: 0,
      vy: 0,
      a: a + Math.PI,
      rot: 0,
      t: 0,
      life: 70,
      th: 0,
      lost: 0,
      leaving: false,
      spot: {x: A.x, y: A.y},
      told: false
    };
    toast(_t('¡Un helicóptero del ejército! A Mi-8 is coming. Hide in a garage or a yard.'), 'warn');
    bulletin(
      'El ejército envía un helicóptero. Se pide a la población mantener la calma.',
      'The army sends a helicopter. The public is asked to stay calm.',
      false
    );
    return;
  }
  const A = ACT(),
    dx = A.x - h.x,
    dy = A.y - h.y,
    d = Math.hypot(dx, dy);
  h.t += dt;
  h.rot += dt * 38;
  h.life -= dt;
  if (!hunt) h.lost += dt;
  if (!h.leaving && (h.life <= 0 || (h.lost > 8 && !S.heliSees) || S.mode === 'title')) {
    h.leaving = true;
    S.heliCd = me.pax.some(p => p.job === 'defector') ? 25 : 120;
    if (S.heliSees) toast(_t('The helicopter has to go home: out of fuel.'), 'good');
  }
  // fly: toward a point above the player, or away when leaving
  let wx, wy, top;
  if (h.leaving) {
    wx = h.x - dx;
    wy = h.y - dy;
    top = 170;
  } else {
    wx = A.x + (S.foot ? 0 : me.vx * 0.5);
    wy = A.y + (S.foot ? 0 : me.vy * 0.5);
    top = clamp((d - 30) * 1.4, 0, 150);
  }
  const ang = Math.atan2(wy - h.y, wx - h.x),
    k = Math.min(1, dt * 1.3);
  h.vx += (Math.cos(ang) * top - h.vx) * k;
  h.vy += (Math.sin(ang) * top - h.vy) * k;
  h.x += h.vx * dt;
  h.y += h.vy * dt;
  const sp = Math.hypot(h.vx, h.vy);
  h.a += wrapA((sp > 20 ? Math.atan2(h.vy, h.vx) : Math.atan2(dy, dx)) - h.a) * Math.min(1, dt * 2.5);
  // does it see the player? Not from far away, not in the first seconds, and never under cover.
  const covered = tileAt(Math.floor(A.x / TS), Math.floor(A.y / TS)) === T.GARAGE,
    sees = !h.leaving && h.t > 2.5 && d < 360 && !covered && S.mode === 'play';
  if (sees && !S.heliSees) {
    if (!h.told) toast(_t('The helicopter has you in its light! Get under cover: a garage or a yard.'), 'warn');
    h.told = true;
  } else if (!sees && S.heliSees && !h.leaving)
    toast(
      covered ? _t('Under cover. The helicopter circles, looking for you.') : _t('The helicopter lost you.'),
      'good'
    );
  S.heliSees = sees;
  // the searchlight lags behind the player and, when it sees nothing, wanders around the last place
  const sx = sees ? A.x : h.spot.x + Math.cos(h.t * 0.7) * 30,
    sy = sees ? A.y : h.spot.y + Math.sin(h.t * 0.9) * 30,
    sd = Math.hypot(sx - h.spot.x, sy - h.spot.y),
    sv = Math.min(sd, 130 * dt);
  if (sd > 0.5) {
    h.spot.x += ((sx - h.spot.x) / sd) * sv;
    h.spot.y += ((sy - h.spot.y) / sd) * sv;
  }
  // the thump of the rotor, louder when near
  h.th -= dt;
  if (h.th <= 0) {
    h.th = 0.1;
    if (d < 800) sfxRotor(clamp(1 - d / 800, 0.05, 1));
  }
  if (h.leaving && d > 1100) S.heli = null;
}
/**
 * The helicopter and its shadow, drawn above the cars and the palms but under the night lighting.
 * Uses: S.heli, ctx, CX, CY, VW, VH, S.heliSees.
 */
function drawHeli() {
  const h = S.heli;
  if (!h) return;
  const sx = Math.round(h.x - CX),
    sy = Math.round(h.y - CY);
  if (sx < -90 || sx > VW + 90 || sy < -90 || sy > VH + 90) return;
  const part = (cx, cy, w, ht, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(cx), Math.round(cy), w, ht);
  };
  // the hull is drawn in local pixels facing right: x forward, y to the side
  const hull = (ox, oy, shadow) => {
    ctx.save();
    ctx.translate(sx + ox, sy + oy);
    ctx.rotate(h.a);
    const col = c => (shadow ? 'rgba(10,6,16,.34)' : c);
    part(-8, -5, 22, 10, col('#566341')); /* cabin */
    part(-8, -5, 22, 2, col('#6b7a52'));
    part(14, -4, 5, 8, col('#4a5636')); /* nose */
    part(16, -3, 3, 6, col('#8fb6c8')); /* cockpit glass */
    part(-30, -1, 22, 3, col('#566341')); /* tail boom */
    part(-32, -5, 2, 9, col('#3f4a2e')); /* tail rotor */
    part(-4, -8, 2, 3, col('#3f4a2e')); /* engine exhausts */
    part(-4, 5, 2, 3, col('#3f4a2e'));
    part(-1, -6, 6, 1, col('#cfd6c0')); /* a red star would be here */
    ctx.restore();
  };
  hull(14, 22, true);
  hull(0, 0, false);
  // the rotor: a faint disc and two spinning blades
  ctx.save();
  ctx.translate(sx, sy - 2);
  ctx.fillStyle = 'rgba(30,34,24,.14)';
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, 6.3);
  ctx.fill();
  ctx.rotate(h.rot);
  ctx.fillStyle = 'rgba(24,28,20,.7)';
  ctx.fillRect(-25, -1, 50, 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = 'rgba(24,28,20,.5)';
  ctx.fillRect(-25, -1, 50, 2);
  ctx.restore();
  // by day a pale ring shows where the light falls
  if (S.heliSees && lightAt(hourNow()).n < 0.3) {
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(h.spot.x - CX, h.spot.y - CY, 22, 15, 0, 0, 6.3);
    ctx.stroke();
  }
}
/**
 * Adds the searchlight (a cone from the helicopter and a bright pool where it lands) to the night light map.
 * @param {CanvasRenderingContext2D} g The light map context. @param {number} a Night strength 0..1.
 * Uses: S.heli, headCone, lightSprites, CX, CY.
 */
function heliLightMap(g, a) {
  const h = S.heli;
  if (!h) return;
  const hx = h.x - CX,
    hy = h.y - CY,
    px = h.spot.x - CX,
    py = h.spot.y - CY,
    d = Math.hypot(px - hx, py - hy),
    cone = headCone();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = a * 0.55;
  g.save();
  g.translate(Math.round(hx), Math.round(hy));
  g.rotate(Math.atan2(py - hy, px - hx));
  g.drawImage(cone, 0, -22, Math.max(20, d), 44);
  g.restore();
  g.globalAlpha = a * 0.95;
  g.drawImage(lightSprites().gen, Math.round(px - 42), Math.round(py - 42), 84, 84);
  g.globalAlpha = 1;
}
