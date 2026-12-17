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
  if (thr > 0) vf += 300 * thr * Math.max(0, 1 - vf / 380) * dt;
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
