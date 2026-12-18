/* ==================== update loop ==================== */
// Per-frame game logic and the day/night clock.
// update(dt) is called by frame() in 36-main.js at a fixed 1/60 s step while S.mode is "play"; it calls the update*
// functions of the other files (player, AI cars, missions, peds, heat...), handles car collisions and sets S.zone
// (the context prompt) and the camera. lightAt and hourNow are used by render() and by the HUD and romance code.
/**
 * Ambient light for a time of day, interpolated between keyframes.
 * @param {number} h Hour of day, 0 to 24.
 * @returns {{c: number[], n: number}} c is the darkness color [r, g, b] used to multiply the scene, n is the night strength from 0 (day) to 1 (full night).
 */
function lightAt(h) {
  // Keyframes [hour, [r, g, b], night strength]; the table wraps back to the 0:00 value at 24.
  const KF = [
    [0, [38, 48, 96], 1],
    [5, [55, 66, 118], 0.9],
    [7, [255, 214, 176], 0.12],
    [9, [255, 250, 236], 0],
    [15, [255, 246, 226], 0],
    [17, [255, 224, 180], 0.05],
    [18.7, [255, 166, 138], 0.22],
    [20, [118, 88, 150], 0.68],
    [21.5, [48, 58, 108], 1],
    [24, [38, 48, 96], 1]
  ];
  for (let i = 0; i < KF.length - 1; i++)
    if (h <= KF[i + 1][0]) {
      const a = KF[i],
        b = KF[i + 1],
        t = (h - a[0]) / (b[0] - a[0]);
      return {c: a[1].map((v, k) => v + (b[1][k] - v) * t), n: a[2] + (b[2] - a[2]) * t};
    }
  return {c: [255, 255, 255], n: 0};
}
/**
 * Current in-game hour. The game clock runs 15 times faster than real seconds (S.clock / 15 hours per second of clock).
 * @returns {number} Hour 0 to 24.
 * Uses: S.startHour, S.clock.
 */
const hourNow = () => (((S.startHour + S.clock / 15) % 24) + 24) % 24;
/**
 * One fixed simulation step: timers (permit, bribe, shortage), player, walker, AI cars, missions, collisions, passengers, peds, effects, police heat, then the interaction zone and camera.
 * @param {number} dt Step length in seconds (1/60).
 * Changes: S (clock, timers, zone, cam, shake, bustT...), me, cars (dead cars are removed), S.wps.
 */
function update(dt) {
  S.clock += dt;
  S.crashCd = Math.max(0, (S.crashCd || 0) - dt);
  loveTrail(dt);
  towStep(dt);
  apagonStep(dt);
  updateHeli(dt);
  carnivalStep(dt);
  escortStep(dt);
  S.pullImmune = Math.max(0, (S.pullImmune || 0) - dt);
  S.permit = Math.max(0, S.permit - dt);
  S.bribeCd = Math.max(0, S.bribeCd - dt);
  S.shortage = Math.max(0, S.shortage - dt);
  // Fuel rationing: the stations' stock is refilled by a tanker (0.3 per second, nothing during a shortage) and used up by other
  // drivers (every 20 to 40 s one station loses 10 to 25).
  if (!S.gasStock) S.gasStock = Object.fromEntries(GAS_Z.map((z, i) => ['s' + i, 100]));
  if (S.shortage <= 0) for (const k in S.gasStock) S.gasStock[k] = Math.min(100, S.gasStock[k] + dt * 0.3);
  S.gasDrain = (S.gasDrain === undefined ? 20 : S.gasDrain) - dt;
  if (S.gasDrain <= 0) {
    S.gasDrain = rand(20, 40);
    const k = 's' + ri(0, GAS_Z.length - 1);
    S.gasStock[k] = Math.max(0, (S.gasStock[k] || 0) - ri(10, 25));
  }
  // S.permitWas holds last step's permit time so the expiry and 30-second warnings fire once, when the value crosses the limit.
  if (S.permitWas > 0 && S.permit <= 0)
    toast(
      me.pax.length
        ? 'Your taxi permit EXPIRED and you have passengers aboard. The police will warn, fine, then chase you! Drop them off, then renew at the garage.'
        : 'Your taxi permit expired. Fine while empty, but renew it at the garage before taking fares.',
      'warn'
    );
  if (S.permitWas > 30 && S.permit <= 30 && S.permit > 0)
    toast(_t('Taxi permit expires in 30 seconds. Renew it at the garage.'), 'warn');
  S.permitWas = S.permit;
  updatePlayer(dt);
  updateFoot(dt);
  updatePedHits(dt);
  updateCrews(dt);
  // The stolen car's heat: it is renewed to HOT_MAX while a cop in pursuit can see it. Otherwise it cools: slowly (0.2 per
  // second) while a patrolling cop can see it, normally when it is hidden, twice as fast when the car stands still, and three
  // times as fast when it is parked in a park or on a plaza. A hot car can always be cooled by hiding it.
  if (me.stolen && S.hotT > 0) {
    if (copSeesAt(me.x, me.y, 300, true)) S.hotT = hotMax();
    else {
      const still = Math.hypot(me.vx, me.vy) < 15,
        tt = tileAt(Math.floor(me.x / TS), Math.floor(me.y / TS)),
        rate = copSeesAt(me.x, me.y, 300) ? 0.2 : still && (tt === T.GRASS || tt === T.PLAZA) ? 3 : still ? 2 : 1;
      S.hotT -= dt * rate;
      if (S.hotT <= 0) {
        S.hotT = 0;
        toast(_t('Nobody is looking for this car any more.'), 'good');
      }
    }
  }
  S.copWatch = '';
  S.copWarnCd = Math.max(0, (S.copWarnCd || 0) - dt);
  S.strikes = Math.max(0, (S.strikes || 0) - dt / 100);
  for (const c of cars) {
    if (!c.static) updateAI(c, dt);
  }
  for (let i = cars.length - 1; i >= 0; i--) if (cars[i].dead) cars.splice(i, 1);
  rivalRespawn(dt);
  paperTick();
  updateMissions(dt);
  updateAnimals(dt);
  updateWrecks(dt);
  {
    // Busted when cornered: a chasing cop within 38 px while the player is slower than 22 px/s. After 3 seconds of this (S.bustT) the player is arrested; the timer drains twice as fast when free.
    let cor = false;
    const sp0 = actSpeed(),
      A = ACT(); // the car, or the walker when the player is on foot
    for (const c of cars)
      if (c.kind === 'cop' && c.state === 'chase' && Math.hypot(c.x - A.x, c.y - A.y) < 38 && sp0 < 22) cor = true;
    S.bustT = cor ? (S.bustT || 0) + dt : Math.max(0, (S.bustT || 0) - dt * 2);
    if (cor && !S.bustW) {
      S.bustW = 1;
      toast(_t('The cops are boxing you in! MOVE!'), 'warn');
    }
    if (!cor) S.bustW = 0;
    if (S.bustT > 3) {
      S.bustT = 0;
      bust('Cornered by the police');
    }
  }
  if (window.__romUpdate) window.__romUpdate(dt);
  // Pairwise car collisions. Pairs farther apart than 0.55 times the sum of their lengths are skipped before the exact carVsCar test. Hits above impulse 22 hurt the player (buses 1.4 times more); a hard cop hit (above 40) adds 0.5 heat at most every 2 s.
  const all = S.fly ? cars.slice() : [me, ...cars]; // a flying car passes over traffic
  for (let i = 0; i < all.length; i++) {
    const a = all[i];
    for (let j = i + 1; j < all.length; j++) {
      const b = all[j],
        dx = a.x - b.x,
        dy = a.y - b.y,
        rr = (a.L + b.L) * 0.55;
      if (dx * dx + dy * dy > rr * rr) continue;
      const imp = carVsCar(a, b);
      if (imp > 0 && a !== me && b !== me) {
        S.aiHits = (S.aiHits || 0) + 1;
        S.aiImp = (S.aiImp || 0) + imp;
        maybeCrash(a, b, imp);
      } /* debug stat: car-vs-car contacts between AI cars */
      if (imp > 0 && (a === me || b === me)) {
        S.meHits = (S.meHits || 0) + 1;
        S.meImp = (S.meImp || 0) + imp;
        const o = a === me ? b : a;
        if (imp > 22) {
          damage(imp, o.kind === 'bus' ? 1.4 : 1);
          S.shake = Math.min(6, S.shake + imp * 0.05);
          sfxCrash(imp);
          spark((a.x + b.x) / 2, (a.y + b.y) / 2, 5);
          if (o.kind === 'civ' || o.kind === 'rival' || o.kind === 'bus') sfxHonk(0.7, o.x, o.t);
        }
        // only when the player is in the car: a crash with the parked car does not make the walking player wanted
        if (o.kind === 'cop' && me.hitCD <= 0 && imp > 40 && !S.foot) {
          me.hitCD = 2;
          S.heat = Math.min(5, S.heat + 0.5);
        }
      }
    }
  }
  for (let i = S.wps.length - 1; i >= 0; i--) {
    if (Math.hypot(me.x - S.wps[i].x, me.y - S.wps[i].y) < 44) {
      toast(_t('Arrived: {0}', S.wps[i].label), 'good');
      S.wps.splice(i, 1);
    }
  }
  updatePax(dt);
  updatePeds(dt);
  updateFx(dt);
  updateCheckpoints(dt);
  updateNews(dt);
  updateMacuto(dt);
  updateHeat(dt);
  // Interaction zone for the HUD prompt and the E/G keys. Later checks override earlier ones: garage, gas pumps (hidden above 140 px/s), car/own car/stealable car near the walker, scrapyard, then the nearest NPC or interactable (only below 110 px/s).
  // zones
  S.zone = null;
  const sp = Math.hypot(me.vx, me.vy);
  if (Math.hypot(ACT().x - GARAGE_Z.x, ACT().y - GARAGE_Z.y) < GARAGE_Z.r)
    S.zone = {k: 'garage', t: "[E] Enter Chicho's garage"};
  GAS_Z.forEach((z, i) => {
    if (Math.hypot(me.x - z.x, me.y - z.y) < z.r)
      S.zone = isHorse()
        ? {k: 'gasx', t: _t('A horse does not drink petrol. Find some grass!')}
        : S.shortage > 0
          ? {k: 'gasx', t: 'SIN COMBUSTIBLE — shortage!'}
          : stockOf(i) < 0.5
            ? {k: 'gasx', t: _t('SIN COMBUSTIBLE — the tanker has not come. Try another station.')}
            : S.ration && S.ration.gi === i && S.ration.used >= RATION - 0.01
              ? {k: 'gasx', t: _t('RACIÓN AGOTADA — {0} per customer. Come back later.', RATION)}
              : tankFull()
                ? {k: 'gas', t: _t('[E] The tank is full')}
                : {
                    k: 'gas',
                    t: S.pump
                      ? _t('Refuelling… {0}% · -${1}', Math.round(me.fuel), S.pump.paid)
                      : _t(
                          '[E] Hold to refuel (tank {0}%, ${1} to fill up)',
                          Math.round(me.fuel),
                          Math.ceil((100 - me.fuel) * pumpPrice())
                        )
                  };
  });
  if (!S.zone && !S.foot && rockPartner())
    S.zone = {k: 'rock', t: _t('[E] Rock the car with the freelancer (${0})', ROCK_PRICE)};
  if (S.rock) S.zone = null;
  if (S.zone && S.zone.k !== 'garage' && sp > 140) S.zone = null;
  if (S.foot && Math.hypot(me.x - S.foot.x, me.y - S.foot.y) < 30)
    S.zone = {k: 'car', t: me.stolen && !me.stolen.owned ? '[G] Get in the stolen car' : '[G] Get in the car'};
  else if (S.foot) {
    const pc = nearestParked(S.foot, 34);
    if (S.myCar && Math.hypot(S.myCar.ent.x - S.foot.x, S.myCar.ent.y - S.foot.y) < 34)
      S.zone = {k: 'own', t: '[G] Back to your almendrón'};
    else if (pc)
      S.zone = {k: 'steal', t: pc.locked && !pc.forced ? '[G] Locked car: try the door' : '[G] Take this car'};
    else if (nearestDriven(S.foot, JACK_REACH))
      S.zone = {k: 'steal', t: _t('[G] Take over this car (throw the driver out)')};
  }
  if (!S.foot && Math.hypot(me.x - CHOP_Z.x, me.y - CHOP_Z.y) < CHOP_Z.r)
    S.zone =
      me.stolen && !me.stolen.owned
        ? {k: 'chop', t: '[E] Desguace: sell or re-plate this car'}
        : {k: 'chop', t: '[E] Desguace (needs a stolen car)'};
  if (sp < 110) {
    let best = null,
      bd = 1e9;
    for (const it of gatherInteractables()) {
      const d = Math.hypot(ACT().x - it.x, ACT().y - it.y);
      if (d < it.r && d < bd) {
        bd = d;
        best = it;
      }
    }
    if (best) S.zone = {k: 'npc', ref: best.mama ? best : best.ref, t: '[E] ' + best.label};
  }
  pumpStep(dt);
  rockStep(dt);
  ownerStep(dt);
  fireStep(dt);
  // Camera leads the car by 0.38 s of velocity (no lead on foot) and eases toward the target; screen shake decays by 14 per second.
  // camera
  const AC = S.foot || me,
    tx = AC.x + (S.foot ? 0 : me.vx * 0.38),
    ty = AC.y + (S.foot ? 0 : me.vy * 0.38);
  S.cam.x += (tx - S.cam.x) * Math.min(1, dt * 4);
  S.cam.y += (ty - S.cam.y) * Math.min(1, dt * 4);
  S.shake = Math.max(0, S.shake - dt * 14);
  if (S.ticker) {
    S.ticker.t -= dt;
    if (S.ticker.t <= 0) S.ticker = null;
  }
}
