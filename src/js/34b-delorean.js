// Easter egg: the Konami code (up up down down left right left right B A) turns the player's car into a flying DeLorean.
// Typing the code again, opening the pause menu, or getting out of the car lands it again.
// Uses: S, me, K, WPX, HPX, tileAt, T, solidTile, toast, spark, sfxStart. Called from: 34-input.js (konami, flyEnd),
// 15-player.js (flyStep), 31-update.js, 17-accidents.js (S.fly skips car and pedestrian collisions), 32-render.js (drawing).
/* ==================== konami code and the flying DeLorean ==================== */
const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA'
];
// How many keys of the code have been typed in a row.
let konamiAt = 0;
/**
 * Feeds one key press to the Konami code detector. When the last key of the code arrives, flight is switched on or off.
 * @param {string} code KeyboardEvent.code of the pressed key. @returns {boolean} True when the code was just completed.
 * Uses/changes: konamiAt.
 */
function konami(code) {
  if (code === KONAMI[konamiAt]) konamiAt++;
  else konamiAt = code === KONAMI[0] ? 1 : 0;
  if (konamiAt < KONAMI.length) return false;
  konamiAt = 0;
  toggleFly();
  return true;
}
/**
 * Switches flight on or off. On foot nothing happens except a hint. Uses/changes: S.fly (see flyStart, flyEnd).
 */
function toggleFly() {
  if (S.mode !== 'play') return;
  if (S.foot) {
    toast(_t('Get back in the car first.'), 'warn');
    return;
  }
  if (S.fly) flyEnd(false);
  else flyStart();
}
/**
 * Takes off: the car becomes a DeLorean that ignores traffic, walls and the sea.
 * Uses/changes: S.fly, S.flyT, me.stall, S.hotT is left alone.
 */
function flyStart() {
  S.fly = true;
  S.flyT = 0;
  me.stall = null;
  sfxStart();
  toast(_t('Great Scott! 1.21 gigawatts! Roads? Where we are going we do not need roads.'), 'good');
  setTimeout(() => {
    if (S.fly && S.mode === 'play') toast(_t('Hold Shift to boost. At 88 mph the tyre tracks catch fire.'));
  }, 3500);
}
/**
 * Lands. If the car is over a building or the sea it is set down on the nearest road tile.
 * @param {boolean} quiet True to skip the message (used by the pause menu). Uses/changes: S.fly, me position and speed.
 */
function flyEnd(quiet) {
  if (!S.fly) return;
  S.fly = false;
  me.vx *= 0.3;
  me.vy *= 0.3;
  const bad = (x, y) => {
    const tx = Math.floor(x / TS),
      ty = Math.floor(y / TS);
    return solidTile(tx, ty) || tileAt(tx, ty) === T.SEA;
  };
  const r = Math.max(me.L, me.W) * 0.6;
  if (
    [
      [0, 0],
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r]
    ].some(([dx, dy]) => bad(me.x + dx, me.y + dy))
  ) {
    const cx = Math.floor(me.x / TS),
      cy = Math.floor(me.y / TS);
    let best = null,
      bd = 1e9;
    for (let ty = cy - 40; ty <= cy + 40; ty++)
      for (let tx = cx - 40; tx <= cx + 40; tx++) {
        if (tx < 1 || ty < 1 || tx >= MW - 1 || ty >= MH - 1 || tileAt(tx, ty) !== T.ROAD) continue;
        const d = (tx - cx) * (tx - cx) + (ty - cy) * (ty - cy);
        if (d < bd) {
          bd = d;
          best = [tx, ty];
        }
      }
    if (best) {
      me.x = best[0] * TS + TS / 2;
      me.y = best[1] * TS + TS / 2;
      me.vx = me.vy = 0;
    }
  }
  if (!quiet) toast(_t('Touchdown. Back to boring old roads.'));
}
/**
 * One step of flight: arcade steering with a high top speed, no collisions and no fuel use. At high speed the car trails fire.
 * @param {number} dt Seconds. Uses/changes: me (position, angle, velocity, thr), S.flyT, K.
 */
function flyStep(dt) {
  const thr = K.up - K.down,
    str = K.right - K.left,
    ca = Math.cos(me.a),
    sa = Math.sin(me.a);
  let vf = me.vx * ca + me.vy * sa;
  // Cruising tops out at 380 px/s (122 km/h), under the 88 mph fire speed (FIRE_PX): to reach it the player must hold Shift
  // (K.run) for the boost, which allows up to 520 px/s (166 km/h). Letting go of Shift slows the car back to cruising speed.
  const cap = K.run && !boostLock ? 520 : 380;
  if (thr > 0) vf += 360 * thr * Math.max(0, 1 - vf / cap) * dt;
  if (vf > cap) vf -= Math.min(vf - cap, (boostLock ? 130 : 160) * dt);
  else if (thr < 0) vf -= 340 * -thr * Math.max(0, 1 + vf / 150) * dt;
  vf -= Math.sign(vf) * Math.min(Math.abs(vf), (thr === 0 ? 80 : 20) * dt + (K.space ? 260 * dt : 0));
  me.a += ((str * 3.4 * Math.min(1, Math.abs(vf) / 40)) / (1 + Math.abs(vf) / 300)) * (vf < 0 ? -1 : 1) * dt;
  me.vx = Math.cos(me.a) * vf;
  me.vy = Math.sin(me.a) * vf;
  me.x = clamp(me.x + me.vx * dt, 12, WPX - 12);
  me.y = clamp(me.y + me.vy * dt, 12, HPX - 12);
  me.thr = thr;
  me.hitCD -= dt;
  S.flyT += dt;
  if (vf > 300 && Math.random() < dt * 40) spark(me.x - Math.cos(me.a) * 12, me.y - Math.sin(me.a) * 12, 2);
}
// 88 mph = 141.62 km/h. The speedometer shows px/s * 0.32 km/h, so the fire trails ignite at 141.62 / 0.32 px/s.
const FIRE_KMH = 141.62,
  FIRE_PX = FIRE_KMH / 0.32,
  FIRE_LIFE = 3,
  FLASH_LEN = 1.1,
  CUT_LEN = 1.5,
  FIRE_BURN = 1; // seconds the boost keeps working after ignition before it is cut
// Burning trail points on the ground {x, y, life, seed} (two lines, one per side, left at 88 mph and above), flying embers
// {x, y, vx, vy, life}, the time-machine flash timer (counts down from FLASH_LEN) and the ignition state.
let fireTr = [],
  embers = [],
  fireAcc = 0,
  fireOn = false,
  flashT = 0,
  cutT = 0,
  burnT = 0, // seconds of boost left after ignition
  boostLock = false; // true: the Shift boost is cut until the car is below FIRE_PX and Shift has been released
/**
 * Real-time tick of the ignition flash and the short cut-scene (letterbox bars and slow motion for CUT_LEN seconds; skipped with reduced
 * flashing). Called every frame from frame() in 36-main.js.
 * @param {number} dt Real seconds.
 * @returns {number} The game speed factor to use for this frame (1 normally, 0.35 during the cut).
 */
function cutTick(dt) {
  flashT = Math.max(0, flashT - dt);
  if (cutT <= 0) return 1;
  cutT = Math.max(0, cutT - dt);
  return S.mode === 'play' ? 0.35 : 1;
}
/**
 * Per-frame fire trails: while flying at 88 mph (141.62 km/h) or faster, flames ignite along both sides of the car's path and
 * burn for FIRE_LIFE seconds, also after the car slows down or lands. At the moment of ignition the screen flashes like a time
 * machine jump, a "whoomp" plays and a toast shows.
 * @param {number} dt Seconds. Uses/changes: fireTr, embers, flashT, S.fly, me.
 */
function fireStep(dt) {
  const sp = Math.hypot(me.vx, me.vy);
  const hot = S.fly && S.mode === 'play' && sp >= FIRE_PX;
  if (hot && !fireOn) {
    sfxIgnite();
    toast(_t('88 mph! The tyre tracks catch fire.'), 'good');
    flashT = FLASH_LEN;
    burnT = FIRE_BURN;
    if (!CALM) cutT = CUT_LEN;
  }
  fireOn = hot;
  // The boost lasts FIRE_BURN seconds after ignition and is then cut: the car slows back down, and Shift works again only when
  // the speed is below the 88 mph level and Shift has been released (so holding it down cannot re-ignite the fire over and over).
  if (hot && burnT > 0) {
    burnT -= dt;
    if (burnT <= 0) boostLock = true;
  }
  if (boostLock && sp < FIRE_PX && !K.run) boostLock = false;
  if (!S.fly) boostLock = false;
  if (hot) {
    fireAcc += dt;
    while (fireAcc > 0.014) {
      fireAcc -= 0.014;
      const ca = Math.cos(me.a),
        sa = Math.sin(me.a),
        bx = me.x - ca * (me.L / 2 + 1),
        by = me.y - sa * (me.L / 2 + 1),
        w = me.W / 2 - 1;
      for (const s of [-1, 1]) {
        const x = bx - sa * w * s,
          y = by + ca * w * s;
        fireTr.push({x, y, life: 0, seed: Math.random() * 9});
        if (Math.random() < 0.12) embers.push({x, y, vx: rand(-14, 14), vy: rand(-46, -20), life: 0});
      }
    }
  }
  for (const f of fireTr) f.life += dt;
  if (fireTr.length) fireTr = fireTr.filter(f => f.life < FIRE_LIFE);
  for (const e of embers) {
    e.life += dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.vx += rand(-30, 30) * dt;
  }
  if (embers.length) embers = embers.filter(e => e.life < 1.1);
}
/**
 * Draws the burning trails on the ground as real flames: every point is a flickering tongue (a red outer flame, an orange body, a
 * yellow core) that rises, sways and shrinks as it ages, over a soft additive glow, with embers drifting up. The flames fade
 * out over FIRE_LIFE seconds. Uses: CX, CY, VW, VH, S.anim, ctx, fireTr, embers.
 */
function drawFireTrails() {
  if (!fireTr.length && !embers.length) return;
  const tm = S.anim * 24;
  ctx.globalCompositeOperation = 'lighter';
  for (const f of fireTr) {
    const sx = f.x - CX,
      sy = f.y - CY;
    if (sx < -10 || sx > VW + 10 || sy < -14 || sy > VH + 10) continue;
    const k = f.life / FIRE_LIFE,
      fade = Math.min(1, (1 - k) * 1.8),
      fl = 0.55 + 0.45 * Math.sin(tm + f.seed * 5) * Math.sin(tm * 0.7 + f.seed * 3),
      h = (2.5 + 7 * (1 - k)) * (0.6 + 0.6 * fl) * Math.min(1, f.life / 0.2),
      sw = Math.sin(tm * 0.6 + f.seed * 2) * 1.4 * (1 - k * 0.5),
      x = Math.round(sx),
      y = Math.round(sy);
    ctx.globalAlpha = 0.16 * fade;
    ctx.fillStyle = '#ff7a1a';
    ctx.fillRect(x - 6, y - 6, 12, 10);
    ctx.globalAlpha = 0.8 * fade;
    ctx.fillStyle = '#c8301a';
    ctx.fillRect(x - 3, y - Math.round(h), 6, Math.round(h) + 1);
    ctx.fillStyle = '#ff8a22';
    ctx.fillRect(x - 2 + Math.round(sw * 0.5), y - Math.round(h * 0.78), 4, Math.round(h * 0.78) + 1);
    ctx.globalAlpha = 0.9 * fade;
    ctx.fillStyle = '#ffd25a';
    ctx.fillRect(x - 1 + Math.round(sw * 0.3), y - Math.round(h * 0.5), 2, Math.round(h * 0.5) + 1);
    ctx.fillStyle = '#fff6d0';
    ctx.fillRect(x, y - Math.round(h * 0.25), 1, Math.round(h * 0.25) + 1);
    ctx.globalAlpha = 0.9 * fade;
    ctx.fillStyle = '#ffe9a0';
    if (fl > 0.8) ctx.fillRect(x + Math.round(sw), y - Math.round(h) - 2, 1, 2);
  }
  for (const e of embers) {
    ctx.globalAlpha = Math.max(0, 1 - e.life / 1.1);
    ctx.fillStyle = e.life < 0.4 ? '#ffe27a' : '#ff7a2a';
    ctx.fillRect(Math.round(e.x - CX), Math.round(e.y - CY), 1, 1);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
/**
 * Draws the time-machine flash over the whole frame when the trails ignite: a blinding white flash, then a blue-white afterglow
 * with light streaks rushing from the centre that fades away. With reduced flashing (CALM) it is only a soft blue-white tint.
 * Uses: flashT, VW, VH, CALM, ctx.
 */
function drawTimeFlash() {
  if (cutT > 0 && !CALM) {
    // letterbox bars slide in and out around the slow-motion moment
    const bar = Math.round(VH * 0.11 * Math.min(1, cutT / 0.2, (CUT_LEN - cutT) / 0.15));
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, VW, bar);
    ctx.fillRect(0, VH - bar, VW, bar);
  }
  if (flashT <= 0) return;
  const k = flashT / FLASH_LEN;
  if (CALM) {
    ctx.fillStyle = 'rgba(200,230,255,' + 0.25 * k + ')';
    ctx.fillRect(0, 0, VW, VH);
    return;
  }
  const white = Math.max(0, (k - 0.7) / 0.3);
  ctx.fillStyle = 'rgba(255,255,255,' + 0.95 * white + ')';
  ctx.fillRect(0, 0, VW, VH);
  const g = ctx.createRadialGradient(VW / 2, VH / 2, 0, VW / 2, VH / 2, Math.max(VW, VH) * 0.7);
  g.addColorStop(0, 'rgba(210,240,255,' + 0.55 * k + ')');
  g.addColorStop(1, 'rgba(70,150,255,' + 0.35 * k + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(200,240,255,' + 0.8 * k + ')';
  ctx.lineWidth = 1;
  const n = 26,
    r0 = (1 - k) * Math.max(VW, VH) * 0.5;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + i * 0.37,
      r1 = r0 + 16 + ((i * 53) % 40);
    ctx.moveTo(VW / 2 + Math.cos(a) * (r0 + (i % 5) * 6), VH / 2 + Math.sin(a) * (r0 + (i % 5) * 6));
    ctx.lineTo(VW / 2 + Math.cos(a) * r1, VH / 2 + Math.sin(a) * r1);
  }
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
}
// The DeLorean sprite (cached by carSprite). Returns the sprite object used while S.fly is set.
const deloSprite = () => carSprite({t: 'delo', col: '#c4c8d0', seed: 1});
/**
 * Draws the flying glow and the flame trail behind the DeLorean, in the car's rotated drawing space.
 * @param {object} s The DeLorean sprite. @param {number} sp Speed in px/s. Uses: S.anim.
 */
function drawFlyFx(s, sp) {
  const f = Math.floor(S.anim * 20) % 2;
  ctx.fillStyle = f ? 'rgba(140,235,255,.95)' : 'rgba(80,190,240,.9)';
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      ctx.fillRect(Math.round(sx * (s.L / 2 - 6)) - 2, Math.round(sy * (s.W / 2 - 0.5)) - 1, 4, 2);
  const len = Math.min(14, Math.max(2, sp / 22));
  for (let k = 0; k < len; k++) {
    ctx.fillStyle =
      k < len * 0.4 ? 'rgba(255,245,200,.95)' : k < len * 0.75 ? 'rgba(255,150,40,.8)' : 'rgba(200,50,20,.5)';
    ctx.fillRect(Math.round(-s.L / 2 - 1 - k * 1.6), -2 + (f && k % 3 === 0 ? 1 : 0), 2, 1);
    ctx.fillRect(Math.round(-s.L / 2 - 1 - k * 1.6), 1 + (f && k % 2 === 0 ? 1 : 0), 2, 1);
  }
}
