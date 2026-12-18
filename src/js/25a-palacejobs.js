/* ==================== palace jobs ==================== */
/*
 * The secretary of the Palacio de la Unidad (palaceTalk in 25-npcs.js) gives five different jobs, one after the other (S.favor is the
 * number done). Job 3 comes after the limousine is yours.
 *   0 ride        an official, a smooth ride (no bumps, no slides)
 *   1 deleg       a foreign delegation: a sightseeing tour of three stops, and the ride must stay smooth
 *   2 envelope    a discreet ride with a sealed envelope: no police (heat) and no dawdling, or the passenger gets out
 *   3 escort      the Minister's limousine drives to a destination: stay close behind it, and no police (the car is a real AI car)
 *   4 defector    a man the army is hunting: an army Mi-8 searches for you. Five seconds in its light and the army is after you
 * Jobs 0, 1, 2 and 4 are official passengers (trait 'vip', field job) who wait at the gate stop; job 3 is the escort (S.escort).
 * Depends on: S, paradas, me, cars, newCar, carSprite, navTarget (via c.goal in updateAI), startApagon, toast. Used by 25-npcs.js,
 * 16-passengers.js, 19a-helicopter.js and 31-update.js (escortStep).
 */
const PALACE_JOB = [
  {
    id: 'ride',
    es: '"Compañero, el Palacio necesita choferes de confianza. Los carros oficiales no tienen gasolina… ni repuestos. Lleve a un funcionario sin un solo golpe y hablamos."',
    en: 'Official rides: carry an official from the gate without a crash or a hard slide. Do three and the Palace lends you a limousine.',
    tip: 0.3
  },
  {
    id: 'deleg',
    es: '"Una delegación extranjera visita La Habana y quieren verlo todo. Tres paradas, una foto en cada una, y ni un frenazo. Es gente muy fina."',
    en: 'A foreign delegation wants the sights: three stops, a photo at each, and no bumps.',
    tip: 0.3
  },
  {
    id: 'envelope',
    es: '"Este sobre no ha pasado por ninguna oficina. Si ve una patrulla, usted no me conoce. Y llegue a tiempo, compañero."',
    en: 'A discreet ride: no police, no heat, and on time. If a cop notices you, the passenger gets out.',
    tip: 0.6
  },
  {
    id: 'escort',
    es: '"El Ministro sale en su coche. Sígalo de cerca, que lo vean a usted detrás, hasta el destino. Con la policía encima, ni se acerque."',
    en: "The Minister's limousine leaves the gate. Follow close behind it all the way to the destination. Stay under 230 px, keep the police away.",
    tip: 0
  },
  {
    id: 'defector',
    es: '"Un técnico quiere irse del país. Oficialmente usted nunca lo vio. El ejército lo busca con un helicóptero. Escóndase en un garaje o un patio si lo ve."',
    en: 'Carry a man the army is hunting. The Mi-8 will search for you: hide in a garage or a yard to shake it. Five seconds in its light and the army is on you.',
    tip: 0.8
  }
];
const PALACE_TOTAL = PALACE_JOB.length;
/**
 * Puts the waiting passenger for palace job k (0, 1, 2 or 4) at the gate stop and points the map to it.
 * @param {object} gate The gate stop. @param {number} k Job index. Uses/changes: gate.q, S.wps, toast.
 */
function queuePalaceJob(gate, k) {
  const job = PALACE_JOB[k].id,
    far = paradas.filter(p => p !== gate && Math.hypot(p.x - gate.x, p.y - gate.y) > (job === 'defector' ? 1400 : 900)),
    d = pick(far.length ? far : paradas.filter(p => p !== gate)),
    lms = paradas.filter(x => x.lm && x !== gate && x !== d);
  let route = null,
    len = Math.hypot(d.x - gate.x, d.y - gate.y);
  if (job === 'deleg' && lms.length >= 2) {
    const s1 = pick(lms),
      s2 = pick(lms.filter(x => x !== s1));
    route = [s1, s2, d];
    len =
      Math.hypot(s1.x - gate.x, s1.y - gate.y) +
      Math.hypot(s2.x - s1.x, s2.y - s1.y) +
      Math.hypot(d.x - s2.x, d.y - s2.y);
  }
  gate.q.push({
    x: gate.x + rand(-4, 4),
    y: gate.y + rand(-4, 4),
    home: gate,
    dest: d,
    fare: Math.round(
      (10 + len / 14) * (job === 'deleg' ? 2 : job === 'defector' ? 2.4 : job === 'envelope' ? 1.8 : 1.6)
    ),
    est: len / 70 + 12 + (route ? 14 : 0),
    route,
    pat: 150,
    mx: 150,
    col: job === 'defector' ? '#5a5a66' : '#1b1b24',
    tour: false,
    trait: 'vip',
    job,
    state: 'wait',
    cool: 0,
    ph: Math.random() * 6
  });
  S.wps.push({x: gate.x, y: gate.y, label: 'Official at the gate'});
  toast(
    route
      ? _t(
          'A delegation waits at the gate. Honk (H) next to them: {0}, {1}, then {2}.',
          route[0].name,
          route[1].name,
          d.name
        )
      : _t('An official waits at the gate. Honk (H) next to him, then take him to {0}.', d.name),
    'good'
  );
}
/**
 * The message when the passenger of a palace job climbs in.
 * @param {object} q The passenger from the queue (q.job). @returns {string} Text for a toast. Uses/changes: S.heliCd (the defector's helicopter).
 */
function palaceBoardMsg(q) {
  if (q.job === 'deleg')
    return _t(
      'The delegation climbs in. Stops: {0}, {1}, then {2}. A photo at each, and no bumps.',
      q.route[0].name,
      q.route[1].name,
      q.route[2].name
    );
  if (q.job === 'envelope') return _t('He clutches a sealed envelope. No police, no heat, and do not dawdle.');
  if (q.job === 'defector') {
    S.heliCd = 0;
    return _t('The defector ducks down in the back. An army Mi-8 is up: get under cover when it comes.');
  }
  return _t('An official climbs in without a word. No bumps, no slides: he is counting.');
}
/**
 * Per-frame check of the palace passengers: the envelope passenger gets out of the deal if the police show up or the ride runs late,
 * and the defector is spotted if the helicopter keeps him in its light for five seconds.
 * @param {object} p A passenger on board (trait vip). @param {number} dt Seconds. Uses/changes: p.failed, S.heat, toast.
 */
function palaceRideStep(p, dt) {
  if (p.job === 'envelope' && !p.failed) {
    if (S.heat > 0.3 || S.chasing > 0) {
      p.failed = 1;
      toast(_t('"Esto no me conviene." The passenger saw the police. This ride will not count.'), 'warn');
    } else if (p.t > p.est * 1.4) {
      p.failed = 1;
      toast(_t('The passenger checks his watch and sighs. Too late: this ride will not count.'), 'warn');
    }
  }
  if (p.job === 'defector') {
    if (S.heliSees && !S.foot) {
      p.seen = (p.seen || 0) + dt;
      if (p.seen > 5 && S.heat < 4) {
        S.heat = 4;
        toast(_t('¡Te vieron! The army is on you.'), 'warn');
      }
    } else p.seen = Math.max(0, (p.seen || 0) - dt * 0.5);
  }
}
/**
 * The extra tip multiplier of a palace job (a fraction of the fare, on top of the ordinary smooth-ride tip).
 * @param {object} q A delivered passenger. @returns {number}
 */
function palaceTip(q) {
  const j = PALACE_JOB.find(x => x.id === q.job);
  return j ? j.tip : 0.3;
}
/**
 * Finds the road node nearest to (x, y) with a road leaving it, and puts the car there on its lane, heading along the road.
 * @param {object} c Car. @param {number} x World x. @param {number} y World y. @returns {boolean}
 */
function placeNear(c, x, y) {
  let best = null;
  for (let i = 0; i <= BX; i++)
    for (let j = 0; j <= BY; j++) {
      const d = Math.hypot(NX(i) - x, NY(j) - y),
        dirs = [0, 1, 2, 3].filter(k => edgeOk(i, j, k));
      if (dirs.length && (!best || d < best.d)) best = {i, j, d, dirs};
    }
  if (!best) return false;
  const d = pick(best.dirs),
    dv = DIRS[d],
    f = 50;
  c.x = NX(best.i) + dv[0] * f - dv[1] * 16;
  c.y = NY(best.j) + dv[1] * f + dv[0] * 16;
  c.ci = best.i;
  c.cj = best.j;
  c.cd = d;
  c.a = Math.atan2(dv[1], dv[0]);
  c.vx = c.vy = 0;
  c.stuck = 0;
  return true;
}
/**
 * Starts the escort: the Minister's limousine appears on the road next to the gate, waits six seconds, then drives to a stop far
 * away. At night the escort starts in a blackout. Uses/changes: S.escort, cars, S.wps, S.apagonT.
 * @param {object} gate The gate stop.
 */
function startEscort(gate) {
  const far = paradas.filter(p => p !== gate && Math.hypot(p.x - gate.x, p.y - gate.y) > 1100),
    dest = pick(far.length ? far : paradas.filter(p => p !== gate)),
    c = newCar('civ');
  c.t = 'limo';
  c.col = '#1b1b24';
  c.roof = undefined;
  c.mass = 2;
  c.cruise = 72;
  c.escort = 1;
  c.goal = {x: dest.x, y: dest.y};
  c.spr = carSprite({t: 'limo', col: c.col, seed: 9, rust: 0});
  c.L = c.spr.L;
  c.W = c.spr.W;
  if (!placeNear(c, gate.x, gate.y)) return;
  cars.push(c);
  S.escort = {c, dest, t: 0, far: 0, warned: 0};
  S.wps.push({x: dest.x, y: dest.y, label: 'Minister: destination'});
  toast(_t("The Minister's limousine is at the gate. It leaves in a few seconds: stay close behind it."), 'good');
  const h = hourNow();
  if ((h >= 21 || h < 5) && !(S.apagonT > 0)) {
    startApagon();
  }
}
/** Ends the escort, with the limousine leaving the world. Uses/changes: S.escort, cars, S.wps. */
function endEscort() {
  const e = S.escort;
  if (!e) return;
  e.c.dead = 1;
  S.wps = S.wps.filter(w => w.label !== 'Minister: destination');
  S.escort = null;
}
/**
 * The escort every frame: the limousine waits for the player, slows down when left behind, and the job fails if the player loses it
 * (over 330 px for 8 s) or the police are after them. At the destination it pays and counts as a favour.
 * @param {number} dt Seconds. Uses/changes: S.escort, S.money, S.favor.
 */
function escortStep(dt) {
  const e = S.escort;
  if (!e || S.mode !== 'play') return;
  const c = e.c;
  e.t += dt;
  if (c.dead || !cars.includes(c)) {
    toast(_t("The Minister's limousine is gone. The job is off."), 'warn');
    endEscort();
    return;
  }
  const A0 = ACT(),
    d = Math.hypot(c.x - A0.x, c.y - A0.y);
  if (e.t < 6) c.cruise = 0;
  else c.cruise = d > 230 ? 18 : 72;
  if (d > 230 && e.t > 6 && !e.warned) {
    e.warned = 1;
    toast(_t('Stay close to the limousine!'), 'warn');
  } else if (d < 150) e.warned = 0;
  e.far = d > 330 ? e.far + dt : Math.max(0, e.far - dt);
  if (e.far > 8) {
    toast(_t('You lost the Minister. The Palace will not forget it.'), 'warn');
    endEscort();
    return;
  }
  if (S.heat >= 1 && e.t > 6) {
    toast(_t('The police are on you. The limousine drives on without you: the job is off.'), 'warn');
    endEscort();
    return;
  }
  if (Math.hypot(c.x - e.dest.x, c.y - e.dest.y) < 110) {
    const pay = 150 + Math.round(clamp(e.t, 0, 120));
    S.money += pay;
    S.earned += pay;
    S.favor++;
    sfxCash();
    ftxt(A0.x, A0.y - 16, '+$' + pay, '#ffd166');
    toast(
      S.favor >= PALACE_TOTAL
        ? _t('The Palace is pleased. That was the last job.')
        : _t('The Minister arrives safely: +${0}. Favour {1} of {2}.', pay, S.favor, PALACE_TOTAL),
      'good'
    );
    endEscort();
  }
}
