/* ==================== the freelancer's offer: "rock the car" ==================== */
// A freelancer on board (trait 'free') offers to rock the car for ROCK_PRICE pesos while it stands still. It is a cartoon
// scene, nothing more: the car bounces on its springs, hearts and "¡Ay!" bubbles float up, boings and giggles play, and the
// freelancer then hops out. A cop who can see the car (within 150 px) spoils it with a fine.
// Depends on: S, me, cars, ftxt, spawnPed, copSeesAt, sfxCash, AU/tone helpers (21-audio.js). Used by 31-update.js (rockStep,
// the E prompt), 34-input.js (rockStart) and 32-render.js (rockOffset, drawRockFx).
const ROCK_PRICE = 30,
  ROCK_LEN = 4.4;
/**
 * @returns {Object|undefined} the freelancer on board who is ready to make the offer, if the car is standing still.
 */
const rockPartner = () =>
  S.mode === 'play' && !S.rock && !me.stall && Math.hypot(me.vx, me.vy) < 25
    ? me.pax.find(p => p.trait === 'free' && !p.reported)
    : undefined;
/**
 * Starts the scene if the player can pay and no cop is watching.
 * Uses/changes: S.rock, S.money.
 */
function rockStart() {
  const p = rockPartner();
  if (!p) return;
  if (S.money < ROCK_PRICE) {
    toast(_t('Not enough pesos: the freelancer wants ${0}.', ROCK_PRICE), 'warn');
    return;
  }
  if (copSeesAt(me.x, me.y, 150)) {
    toast(_t('Not here: a cop can see the car!'), 'warn');
    return;
  }
  S.money -= ROCK_PRICE;
  S.rock = {t: 0, p, h: [], boing: 0, gig: 0.9};
  me.vx = me.vy = 0;
  sfxCash();
}
/**
 * Per-frame update of the scene: bounces and sounds, hearts, the cop check, and the finish.
 * @param {number} dt Seconds. Uses/changes: S.rock, me, me.pax.
 */
function rockStep(dt) {
  const r = S.rock;
  if (!r) return;
  if (S.mode !== 'play' || !me.pax.includes(r.p)) {
    S.rock = null;
    return;
  }
  me.vx = me.vy = 0;
  r.t += dt;
  r.boing -= dt;
  r.gig -= dt;
  if (r.boing <= 0) {
    r.boing = 0.32;
    sfxBoing(0.8 + (r.t / ROCK_LEN) * 0.5);
  }
  if (r.gig <= 0) {
    r.gig = 1.1;
    sfxGiggle();
    ftxt(me.x + rand(-6, 6), me.y - 20, pick(['¡Ay!', '¡Ay, mi madre!', 'Hihi!', '¡Oye!']), '#ff9ecb');
  }
  if (Math.random() < dt * 7) r.h.push({x: rand(-8, 8), y: -4, v: rand(14, 26), life: 0});
  r.h.forEach(h => {
    h.life += dt;
    h.y -= h.v * dt;
  });
  r.h = r.h.filter(h => h.life < 1.6);
  if (copSeesAt(me.x, me.y, 150)) {
    const fine = Math.min(S.money, 60);
    S.money -= fine;
    S.heat = Math.max(S.heat, 1);
    me.pax.splice(me.pax.indexOf(r.p), 1);
    S.rock = null;
    ftxt(me.x, me.y - 22, '¡Policía!', '#ff7a7a');
    toast(_t('A cop spotted the rocking car: -${0}. The freelancer jumps out and runs.', fine), 'warn');
    return;
  }
  if (r.t >= ROCK_LEN) {
    me.pax.splice(me.pax.indexOf(r.p), 1);
    S.rock = null;
    sfxTada();
    ftxt(me.x, me.y - 22, '💋', '#ff9ecb');
    toast(_t('The freelancer straightens up, waves and strolls off with a big smile.'), 'good');
    spawnPed(me.x + 14, me.y + 10, true);
  }
}
/**
 * @returns {{x:number,y:number,a:number}} the extra offset (pixels) and wobble (radians) of the player's car while it rocks.
 */
function rockOffset() {
  const r = S.rock;
  if (!r) return {x: 0, y: 0, a: 0};
  const k = Math.min(1, r.t / 0.6, (ROCK_LEN - r.t) / 0.6 + 0.2) * Math.sin(r.t * 19);
  return {x: k * 1.2, y: Math.abs(k) * -1.5, a: k * 0.03};
}
/**
 * Draws the hearts rising from the car (in world space). Uses: CX, CY, ctx, S.rock.
 */
function drawRockFx() {
  const r = S.rock;
  if (!r) return;
  const sx = Math.round(me.x - CX),
    sy = Math.round(me.y - CY);
  r.h.forEach(h => {
    const x = Math.round(sx + h.x + Math.sin(h.life * 5) * 2),
      y = Math.round(sy + h.y - 6);
    ctx.globalAlpha = Math.max(0, 1 - h.life / 1.6);
    ctx.fillStyle = '#ff5c93';
    ctx.fillRect(x - 2, y, 2, 2);
    ctx.fillRect(x + 1, y, 2, 2);
    ctx.fillRect(x - 2, y + 1, 5, 2);
    ctx.fillRect(x - 1, y + 3, 3, 1);
    ctx.fillRect(x, y + 4, 1, 1);
  });
  ctx.globalAlpha = 1;
}
