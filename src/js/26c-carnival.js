/* ==================== the comparsa: a carnival conga line ==================== */
/*
 * On some evenings a comparsa comes down a street: a float with drums and a speaker, and a conga line of dancers behind it, all
 * moving slowly (22 px/s) along a road band for about 80 seconds. It blocks the road (traffic queues up behind it, like in any
 * Havana carnival), the drums play louder as you get closer, and a taxi that tags along slowly near the float joins the party:
 * the crowd tosses pesos, passengers tip, and after a while the street gives you reputation. Do not run over the dancers.
 * Depends on: S, me, cars, peds, newCar, spawnPed, placeOnRoad, toast, bulletin, ftxt, fx, tone, nz, A(). Used by 31-update.js
 * (carnivalStep), 16-passengers.js (updatePeds skips p.par), 14-ai-cars.js (updateAI skips the float) and 32-render.js.
 */
const CARN_SPEED = 22,
  CARN_LEN = 1700,
  CARN_COLS = ['#ff4fa8', '#ffd166', '#2ec4b6', '#ff7a3a', '#8a5ac8', '#4aa3ff', '#7ae582', '#ff4d6d'];
/**
 * One drum beat of the comparsa: a pattern of low and high conga hits, a slap and a clave click, repeating every 8 steps.
 * @param {number} i Step number. @param {number} v Loudness 0..1 (from the distance). Uses: tone, nz, A, AU.
 */
function sfxConga(i, v) {
  if (!A()) return;
  const t = AU.ctx.currentTime,
    s = i % 8;
  if (s === 0 || s === 5) tone(150, t, 0.16, 'sine', 0.2 * v, 400, AU.master);
  if (s === 1 || s === 2 || s === 6) tone(330, t, 0.09, 'triangle', 0.13 * v, 1500, AU.master);
  if (s === 3 || s === 7) nz(t, 0.05, 2200, 1.2, 0.12 * v, 'bandpass', AU.master);
  if (s === 0 || s === 3 || s === 6) tone(1900, t, 0.03, 'square', 0.04 * v, 4000, AU.master);
  if (i % 16 === 8) {
    tone(494, t, 0.12, 'sawtooth', 0.05 * v, 1800, AU.master);
    tone(587, t + 0.12, 0.2, 'sawtooth', 0.05 * v, 1800, AU.master);
  }
}
/**
 * Starts a comparsa on the road band nearest to the player: the float appears 650 px west of the player (clamped to the map) and
 * the dancers line up behind it. Uses/changes: S.carn, cars (the float), peds (the dancers), toast, bulletin.
 */
function startCarnival() {
  const A0 = ACT(),
    k = clamp(Math.round((A0.y / TS - 2) / P), 0, BY),
    y = (k * P + 2) * TS,
    x0 = clamp(A0.x - 650, 120, WPX - CARN_LEN - 120);
  const fl = newCar('civ');
  fl.kind = 'float';
  fl.t = 'truck';
  fl.col = '#ff4fa8';
  fl.roof = '#ffd166';
  fl.float = 1;
  fl.x = x0;
  fl.y = y;
  fl.a = 0;
  fl.vx = CARN_SPEED;
  fl.vy = 0;
  fl.mass = 4;
  fl.spr = carSprite({t: 'truck', col: fl.col, roof: fl.roof, seed: 5, rust: 0});
  fl.L = fl.spr.L;
  fl.W = fl.spr.W;
  cars.push(fl);
  const dancers = [];
  for (let i = 0; i < 12; i++) {
    const p = spawnPed(x0 - 30 - i * 13, y + (i % 2 ? 8 : -8));
    p.par = 1;
    p.col = pick(CARN_COLS);
    p.sp = 0;
    p.dx = 1;
    p.dy = 0;
    dancers.push(p);
  }
  S.carn = {fl, dancers, x0, y, bt: 0, step: 0, join: 0, tip: 4, said: false, honkCd: 0};
  S.carnCd = rand(300, 500);
  toast(
    _t('¡Comparsa! A carnival conga line comes down the street. Follow the float slowly and the crowd will tip you.'),
    'good'
  );
  bulletin(
    '¡Comparsa en la calle! Hay música, baile y tráfico.',
    'Carnival! Music, dancing and traffic in the street.',
    false
  );
}
/** Ends the comparsa: the float and the dancers leave the world. Uses/changes: S.carn, cars, peds. */
function endCarnival() {
  const c = S.carn;
  if (!c) return;
  c.fl.dead = 1;
  for (const p of c.dancers) {
    const i = peds.indexOf(p);
    if (i >= 0) peds.splice(i, 1);
  }
  S.carn = null;
}
/**
 * The comparsa every frame: starts one on some evenings, moves the float and the dancers, plays the drums, and pays the player who
 * follows the float. Called from update(). Uses/changes: S.carn, S.carnCd, S.money, fx, peds.
 * @param {number} dt Seconds.
 */
function carnivalStep(dt) {
  if (S.mode !== 'play') return;
  const c = S.carn;
  if (!c) {
    S.carnCd = (S.carnCd === undefined ? 90 : S.carnCd) - dt;
    const h = hourNow();
    if (S.carnCd <= 0 && h >= 17 && h < 22) {
      S.carnCd = rand(60, 120);
      if (Math.random() < 0.6) startCarnival();
    }
    return;
  }
  const fl = c.fl;
  // the float is moved by the script (it cannot be pushed away)
  fl.x += CARN_SPEED * dt;
  fl.y = c.y;
  fl.vx = CARN_SPEED;
  fl.vy = 0;
  fl.a = 0;
  const A0 = ACT(),
    d = Math.hypot(fl.x - A0.x, fl.y - A0.y);
  c.dancers.forEach((p, i) => {
    p.x = fl.x - 34 - i * 13 + Math.sin(S.anim * 5 + i) * 3;
    p.y = c.y + (i % 2 ? 9 : -9) + Math.cos(S.anim * 4 + i * 2) * 2;
    p.dx = 1;
    p.ph += dt * 7;
    p.jump = (S.anim * 3 + i * 0.37) % 0.25;
    p.flee = 0;
  });
  // the drums: eighth notes at 130 beats a minute, louder near the float
  c.bt -= dt;
  while (c.bt <= 0) {
    c.bt += 0.23;
    const v = clamp(1 - d / 750, 0, 1);
    if (v > 0.03) sfxConga(c.step, v);
    c.step++;
  }
  if (Math.random() < dt * 2) ftxt(fl.x + rand(-12, 12), fl.y - 12, pick(['♪', '♫', '♪']), pick(CARN_COLS));
  // tagging along: near the float and slow (the player's car, or on foot)
  const slow = actSpeed() < 45;
  if (d < 90 && slow) {
    c.join += dt;
    c.tip -= dt;
    if (c.tip <= 0) {
      c.tip = rand(3.5, 5.5);
      const t = ri(4, 12) + me.pax.length * 3;
      S.money += t;
      S.earned += me.pax.length ? t : 0;
      sfxCash();
      ftxt(A0.x, A0.y - 14, '+$' + t + ' ' + pick(['¡Dale!', '¡Asere!', '¡Qué rico!']), '#ffd166');
    }
    if (c.join > 20 && !c.said) {
      c.said = true;
      addRep(1);
      toast(_t('¡Te uniste a la comparsa! The street knows your name: +1 reputation.'), 'good');
    }
  }
  c.honkCd -= dt;
  // the end of the street
  if (fl.x > c.x0 + CARN_LEN || Math.hypot(fl.x - A0.x, fl.y - A0.y) > 1500) endCarnival();
}
/**
 * A honk near the dancers: they cheer and toss a few pesos (once every three seconds). Called from the honk key in 34-input.js.
 * Uses/changes: S.carn.honkCd, S.money.
 */
function carnivalHonk() {
  const c = S.carn;
  if (!c || c.honkCd > 0) return;
  const A0 = ACT();
  if (Math.hypot(c.fl.x - A0.x, c.fl.y - A0.y) > 110) return;
  c.honkCd = 3;
  const t = ri(2, 6);
  S.money += t;
  ftxt(A0.x, A0.y - 14, '¡Eeeh! +$' + t, '#ff9ecb');
}
/**
 * Bunting, a speaker and flags on the float, drawn in the float's own coordinates (the context is already moved and turned).
 * @param {object} c The float car. Uses: ctx, S.anim.
 */
function drawFloatDecor(c) {
  const L = c.spr.L,
    W = c.spr.W;
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = CARN_COLS[(i + Math.floor(S.anim * 2)) % CARN_COLS.length];
    ctx.fillRect(-L / 2 + 3 + i * Math.floor((L - 8) / 6), -W / 2 + 1 + (i % 2), 2, 2);
    ctx.fillRect(-L / 2 + 3 + i * Math.floor((L - 8) / 6), W / 2 - 3 - (i % 2), 2, 2);
  }
  ctx.fillStyle = '#222';
  ctx.fillRect(-3, -3, 7, 6);
  ctx.fillStyle = Math.floor(S.anim * 8) % 2 ? '#555' : '#333';
  ctx.fillRect(-2, -2, 5, 4);
}
