/* ==================== taking over driven cars, and owners who drive away ==================== */
// Carjacking: on foot, G next to a civilian car that is being driven slowly (below JACK_V px/s) throws the driver out and puts
// the player behind the wheel, like stealing a parked car but with a witness: the heat is at least 1 star and the driver runs.
// Owners: parked motorcycles and horse carts (and one parked car in six) belong to someone who may spot a thief hovering
// nearby and ride off. After OWNER_WAIT seconds with the player on foot within OWNER_R px, an owner reacts with probability 0.5
// (decided once per vehicle): shouts, and the vehicle pulls out along its street for a moment and then joins the traffic.
// Depends on: cars, peds, me, S, spawnPed, stealCar (18-theft.js), placeOnRoad (14-ai-cars.js), SPEC, MODEL_MASS, MODEL_CRUISE,
// ftxt, toast, sfx*. Used by: 29-onfoot.js (toggleFoot), 31-update.js (prompt and ownerStep).
const JACK_V = 130,
  JACK_REACH = 48,
  OWNER_R = 95,
  OWNER_WAIT = 2.2,
  PULL_OUT = 1.6;
/**
 * Finds the nearest driven civilian car within reach of the walker (measured to the car body like nearestParked).
 * @param {{x:number,y:number}} f The walker. @param {number} maxD Reach in pixels.
 * @returns {Object|null} A car with kind "civ" that moves slower than JACK_V, or null.
 */
function nearestDriven(f, maxD) {
  let best = null,
    bd = maxD;
  for (const c of cars) {
    if (c.kind !== 'civ' || c.dead || c.static || Math.hypot(c.vx, c.vy) > JACK_V) continue;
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
 * @param {{x:number,y:number}} f The walker.
 * @returns {boolean} True if a driven civilian car is close to the walker but moving too fast to grab.
 */
function fastCarNear(f) {
  return cars.some(
    c =>
      c.kind === 'civ' &&
      !c.dead &&
      !c.static &&
      Math.hypot(c.vx, c.vy) > JACK_V &&
      Math.hypot(c.x - f.x, c.y - f.y) < 70
  );
}
/**
 * @param {{x:number,y:number}} f The walker.
 * @returns {boolean} True if a bus, police car, ambulance, rival or fleet taxi is right next to the walker (these cannot be taken).
 */
function protectedCarNear(f) {
  return cars.some(
    c => ['bus', 'cop', 'amb', 'tow', 'rival', 'fleet'].includes(c.kind) && Math.hypot(c.x - f.x, c.y - f.y) < 40
  );
}
/**
 * Takes over a driven car: the driver is thrown out and runs off shouting, and the car becomes the player's stolen car.
 * @param {Object} c A car from nearestDriven. Uses/changes: cars, peds, S.heat, plus everything stealCar changes.
 */
function carjack(c) {
  if (me.pax.length) {
    toast(_t('Drop your passengers off first.'), 'warn');
    return;
  }
  const side = c.a + Math.PI / 2,
    p = spawnPed(c.x + Math.cos(side) * 14, c.y + Math.sin(side) * 14, true);
  p.flee = 8;
  p.dx = Math.cos(side) < 0 ? -1 : 1;
  ftxt(p.x, p.y - 14, pick(['¡Mi carro!', '¡Ladrón!', '¡Socorro!', '¡Ay, mi madre!']), '#ff7a7a');
  Object.assign(c, {
    fuel: ri(25, 80),
    brk: ri(0, 35),
    rust: c.rust || ri(0, 8),
    locked: false,
    alarm: false,
    jack: true
  });
  stealCar(c);
  S.heat = Math.max(S.heat, 1);
  toast(_t('You threw the driver out and took the wheel! Someone saw it all.'), 'warn');
}
/**
 * Per-frame update of vehicles whose owners notice a thief: counts how long the player has loitered on foot beside each
 * owned parked vehicle, lets some owners shout and drive away, and moves vehicles that are pulling out.
 * @param {number} dt Seconds. Uses/changes: cars (c.watch, c.owner, c.leave), S.
 */
function ownerStep(dt) {
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i];
    if (c.kind !== 'parked' || !c.owner || c.mine) continue;
    if (c.leave !== undefined) {
      // pulling out along the street, faster and faster, then it becomes ordinary traffic somewhere else
      c.leave += dt;
      const sp = Math.min(150, 25 + c.leave * 90);
      c.x += Math.cos(c.a) * sp * dt;
      c.y += Math.sin(c.a) * sp * dt;
      if (c.leave > PULL_OUT) {
        const k = cars.indexOf(c);
        c.kind = 'civ';
        c.static = false;
        c.spec = SPEC.civ;
        c.mass = MODEL_MASS[c.t] || 1;
        c.cruise = MODEL_CRUISE[c.t] ? rand(MODEL_CRUISE[c.t][0], MODEL_CRUISE[c.t][1]) : rand(50, 85);
        c.state = 'patrol';
        c.owner = false;
        delete c.leave;
        if (!placeOnRoad(c, 300) && k >= 0) cars.splice(k, 1);
      }
      continue;
    }
    if (c.warned) continue;
    if (S.foot && Math.hypot(c.x - S.foot.x, c.y - S.foot.y) < OWNER_R) c.watch = (c.watch || 0) + dt;
    else c.watch = Math.max(0, (c.watch || 0) - dt);
    if (c.watch > OWNER_WAIT) {
      c.warned = true;
      if (Math.random() < 0.5) {
        c.leave = 0;
        ftxt(
          c.x,
          c.y - 16,
          c.t === 'moto' ? '¡Esa es mi moto!' : c.t === 'cart' ? '¡Mi caballo!' : '¡Oye! ¡Ese es mi carro!',
          '#ff7a7a'
        );
        sfxHonk(0.8, c.x, c.t);
      }
    }
  }
}
