/* ==================== passengers ==================== */
// ---- passenger personalities ----
// Some fares have a trait (q.trait on waiting passengers, p.trait on board). None before the third delivered fare.
//   talker   (+30% fare as a tip if the ride is smooth; chats along the way)
//   drunk    (pays 30% more, but is sick if you drive roughly: half fare and a cleaning bill)
//   free     (a "freelancer" of the opposite sex to the player, who pays 60% more; the police fine you if a cop sees the ride)
//   informer (tips off the police if you are doing something illegal while they ride; a clean ride earns a +35% tip)
// "Roughness" (p.rough) rises with crashes (paxJolt, called from damage() in 15-player.js) and sideways slides, and falls over time.
//   vip      (an official from the Palacio de la Unidad, only through the palace secretary: a smooth ride pays +30% and counts as a
//            favour towards the limousine; a rough one pays half and counts for nothing)
const TRAITS = ['talker', 'drunk', 'informer', 'free', 'vip'];
// Names shown when hovering a seat in the HUD, and the emoji shown on the seat.
const TRAIT_NAME = {
  talker: 'Talker',
  drunk: 'Tipsy',
  informer: 'Man in sunglasses',
  free: 'Freelancer',
  vip: 'Official'
};
const TRAIT_ICON = {talker: '💬', drunk: '🍺', informer: '🕶', free: '💃', vip: '🎩'};
// Roughness at which a drunk passenger is sick.
const SICK_AT = 55;
// Seconds of offence before an informer reports you.
const SNITCH_AT = 4;
/**
 * Picks a trait for a new waiting passenger: about 48 percent get one: freelancers (16 percent) from the start, the others after 3 delivered fares.
 * @returns {string|undefined} One of TRAITS, or undefined for an ordinary passenger.
 */
function rollTrait() {
  const r = Math.random();
  // freelancers (about 16 percent) can be waiting from the start; the other traits come after 3 delivered fares
  if (r < 0.16) return 'free';
  if (S.delivered < 3) return undefined;
  return r < 0.3 ? 'talker' : r < 0.4 ? 'drunk' : r < 0.48 ? 'informer' : undefined;
}
/**
 * Adds roughness to every drunk passenger on board after a crash.
 * @param {number} imp Impact speed in px/s (only hits above 20 count). Uses/changes: me.pax[].rough.
 */
function paxJolt(imp) {
  for (const p of me.pax)
    if (p.trait === 'drunk' || p.trait === 'talker' || p.trait === 'vip') p.rough = (p.rough || 0) + imp * 0.7;
}
// Things talkers say in a floating text above the car.
const TALK_LINES = [
  '…and my cousin in Miami says the coffee there is terrible.',
  'Turn left! No, the other left. Never mind.',
  'In 1959 this street had trams, you know.',
  'My wife says I talk too much. What do you think?',
  'You drive like my brother-in-law, God rest his Moskvitch.'
];
/**
 * Per-frame effects of passenger traits for everyone on board: talkers chat, drunks get sick if the ride is rough,
 * informers report offences (no permit, overloaded, or police already interested) after SNITCH_AT seconds.
 * @param {number} dt Seconds. Uses/changes: me.pax (rough, say, snitch, sick, reported), S.money, S.heat, S.lost.
 */
function updateTraits(dt) {
  const slip = Math.abs(-me.vx * Math.sin(me.a) + me.vy * Math.cos(me.a));
  for (let i = me.pax.length - 1; i >= 0; i--) {
    const p = me.pax[i];
    if (!p.trait) continue;
    if (p.trait === 'vip') palaceRideStep(p, dt);
    if (p.trait === 'talker' || p.trait === 'drunk' || p.trait === 'vip')
      p.rough = Math.max(0, (p.rough || 0) - 3 * dt + (slip > 100 ? (slip - 100) * 0.06 * dt : 0));
    if (p.trait === 'talker') {
      p.say = (p.say === undefined ? 4 : p.say) - dt;
      if (p.say <= 0) {
        p.say = rand(9, 14);
        ftxt(me.x, me.y - 22, _t(pick(TALK_LINES)), '#fff3b0');
      }
    } else if (p.trait === 'drunk') {
      if (p.rough >= SICK_AT && !p.sick) {
        p.sick = true;
        const clean = 8;
        S.money = Math.max(0, S.money - clean);
        ftxt(me.x, me.y - 22, '🤢', '#9be36a');
        toast(_t('Your passenger was sick in the back seat! Half fare, -${0} for cleaning.', clean), 'warn');
      }
    } else if (p.trait === 'free' && !p.reported) {
      // a cop who can see the car (within 150 px) for 3 s fines the driver; the freelancer jumps out
      p.snitch = copSeesAt(me.x, me.y, 150) ? (p.snitch || 0) + dt : Math.max(0, (p.snitch || 0) - dt);
      if (p.snitch >= 3) {
        p.reported = true;
        const fine = Math.min(S.money, 40);
        S.money -= fine;
        me.pax.splice(i, 1);
        ftxt(me.x, me.y - 22, '¡Policía!', '#ff7a7a');
        toast(
          _t('The police saw you with a freelancer: -${0}. The freelancer jumps out and disappears.', fine),
          'warn'
        );
      }
    } else if (p.trait === 'informer' && !p.reported) {
      const bad = S.permit <= 0 || me.pax.length > 6 || S.heat >= 1;
      p.snitch = bad ? (p.snitch || 0) + dt : Math.max(0, (p.snitch || 0) - dt);
      if (p.snitch >= SNITCH_AT) {
        p.reported = true;
        S.heat = Math.max(S.heat, 2);
        me.pax.splice(i, 1);
        ftxt(me.x, me.y - 22, '¡Chivato!', '#ff7a7a');
        toast(_t('¡Chivato! The man in sunglasses reported you and ran off. The police are on alert.'), 'warn');
      }
    }
  }
}
/**
 * Adds one waiting passenger to a random taxi stop, with a destination at least 420 px away. Does nothing if 20 are already waiting.
 * Fare is 8 + distance / 14 dollars (x2.2 for a tourist at a landmark stop, 35% chance there). est is the expected ride time in
 * seconds, used for the tip. pat is how long they wait before leaving (seconds).
 * Uses/changes: paradas[].q (stop queues).
 */
function spawnPax() {
  let waiting = 0;
  paradas.forEach(p => (waiting += p.q.length));
  if (waiting >= 20) return;
  for (let t = 0; t < 14; t++) {
    const p = pick(paradas);
    if (p.q.length >= 2) continue;
    const d = pick(paradas);
    if (d === p) continue;
    const dist = Math.hypot(d.x - p.x, d.y - p.y);
    if (dist < 420) continue;
    // A tourist at a landmark wants a tour: two sightseeing stops at other landmarks, then the drop-off (see the tour code in updatePax).
    const lms = paradas.filter(x => x.lm && x !== p && x !== d),
      honey = loveOn() && lms.length >= 2 && Math.random() < 0.5,
      tour = honey || (p.lm && lms.length >= 2 && Math.random() < 0.35);
    const trait = tour ? undefined : rollTrait();
    let route = null,
      len = dist;
    if (tour) {
      const s1 = pick(lms),
        s2 = pick(lms.filter(x => x !== s1));
      route = [s1, s2, d];
      len =
        Math.hypot(s1.x - p.x, s1.y - p.y) + Math.hypot(s2.x - s1.x, s2.y - s1.y) + Math.hypot(d.x - s2.x, d.y - s2.y);
    }
    p.q.push({
      x: p.x + rand(-5, 5),
      y: p.y + rand(-5, 5),
      home: p,
      dest: d,
      fare: Math.round(
        (8 + len / 14) *
          (tour ? (honey ? 2.8 : 2.2) : 1) *
          (trait === 'drunk' ? 1.3 : 1) *
          (trait === 'free' ? 1.6 : 1) *
          (S.apagonT > 0 ? 1.3 : 1)
      ),
      est: len / 85 + 9 + (tour ? 14 : 0),
      route,
      pat: rand(32, 46) * (tour ? 0.75 : 1) * (trait === 'free' ? 1.5 : 1),
      mx: 0,
      col: honey ? '#ff7aa8' : tour ? '#ffd700' : trait === 'free' ? '#b6ff3d' : pick(SHIRTS),
      tour,
      honey,
      trait,
      state: 'wait',
      cool: 0,
      ph: Math.random() * 6
    });
    p.q[p.q.length - 1].mx = p.q[p.q.length - 1].pat;
    return;
  }
}
/**
 * Per-frame update of waiting and riding passengers. Spawns new ones, makes them walk to the player's car after a honk (S.hail),
 * boards them (up to capacity()), and pays them out when the car reaches their destination slowly enough.
 * @param {number} dt Seconds.
 * Uses/changes: S.spawnT, S.hail, S.money, S.earned, S.delivered, me.pax, paradas queues. Pig and date passengers from missions
 * go to pigDelivered / rideArrived instead of paying.
 */
function updatePax(dt) {
  S.spawnT -= dt;
  if (S.spawnT <= 0) {
    S.spawnT = rand(1.4, 3) * (S.apagonT > 0 ? 0.6 : 1);
    spawnPax();
  }
  if (S.hail > 0) S.hail -= dt;
  const sp = Math.hypot(me.vx, me.vy);
  for (const p of paradas)
    for (let i = p.q.length - 1; i >= 0; i--) {
      const q = p.q[i];
      q.cool -= dt;
      if (q.state === 'wait') {
        q.pat -= dt;
        if (q.pat <= 0) {
          p.q.splice(i, 1);
          continue;
        }
        if (S.hail > 0 && q.cool <= 0 && !me.stall) {
          const d = Math.hypot(me.x - q.x, me.y - q.y);
          if (d < 120 && clearLine(q.x, q.y, me.x, me.y)) q.state = 'come';
        }
      } else {
        // "come" state: the passenger walks toward the player's car at 46 px/s, and gives up if it is over 200 px away,
        // out of sight, or the car is stalled.
        // come
        const dx = me.x - q.x,
          dy = me.y - q.y,
          d = Math.hypot(dx, dy);
        if (d > 200 || !clearLine(q.x, q.y, me.x, me.y) || me.stall) {
          q.state = 'wait';
          continue;
        }
        if (d > 9) {
          q.x += (dx / d) * 46 * dt;
          q.y += (dy / d) * 46 * dt;
        }
        q.pat -= dt * 0.3;
        if (d < 16 && sp < 130) {
          if (me.pax.length >= capacity()) {
            q.state = 'wait';
            q.cool = 3;
            ftxt(q.x, q.y - 12, _t('¡Lleno!'), '#ff7a7a');
          } else {
            p.q.splice(i, 1);
            me.pax.push({
              dest: q.route ? q.route[0] : q.dest,
              fare: q.fare,
              est: q.est,
              t: 0,
              col: q.col,
              bail: 0,
              trait: q.trait,
              job: q.job,
              rough: 0,
              route: q.route || undefined,
              honey: q.honey,
              leg: 0,
              sights: 0,
              paid: 0
            });
            if (q.honey)
              toast(
                _t(
                  'Newlyweds! A romantic tour: {0}, {1}, then {2}. A photo at each sight, and they tip well.',
                  q.route[0].name,
                  q.route[1].name,
                  q.route[2].name
                ),
                'good'
              );
            else if (q.route && !q.job)
              toast(
                _t(
                  'A tourist wants the tour: {0}, {1}, then {2}. Stop a moment at each sight for a photo.',
                  q.route[0].name,
                  q.route[1].name,
                  q.route[2].name
                )
              );
            if (q.trait)
              toast(
                q.trait === 'talker'
                  ? _t('A talker climbs in: a smooth ride earns a bigger tip.')
                  : q.trait === 'drunk'
                    ? _t('A tipsy passenger climbs in. Go easy on the corners!')
                    : q.trait === 'free'
                      ? _t('A freelancer climbs in and gives you a wink. Keep an eye out for the police!')
                      : q.trait === 'vip'
                        ? palaceBoardMsg(q)
                        : _t('A man in sunglasses climbs in. He is scribbling notes…')
              );
            ftxt(me.x, me.y - 14, '→ ' + q.dest.name, '#9be3c4');
            sfxBoard();
            if (me.pax.length > 6) toast(_t("Overloaded! The inspectors won't like this…"), 'warn');
          }
        }
      }
    }
  // dropoff
  for (const q of me.pax) q.t += dt;
  updateTraits(dt);
  if (!me.stall) {
    for (let i = me.pax.length - 1; i >= 0; i--) {
      const q = me.pax[i];
      const d = Math.hypot(me.x - q.dest.x, me.y - q.dest.y);
      if (q.route && q.leg < q.route.length - 1) {
        // a sightseeing stop: stay within 62 px at under 60 px/s for 2 s; the tourist takes a photo and pays a small fee
        if (d < 62 && sp < 60) {
          q.look = (q.look || 0) + dt;
          if (q.look > 2) {
            const fee = Math.round(q.fare * 0.12);
            q.look = 0;
            q.sights++;
            q.paid += fee;
            S.money += fee;
            S.earned += fee;
            q.leg++;
            q.dest = q.route[q.leg];
            ftxt(me.x, me.y - 16 - i * 3, '📷 +$' + fee, '#ffd166');
            sfxCash();
            toast(_t('Click! Next stop: {0}.', q.dest.name), 'good');
          }
        } else q.look = Math.max(0, (q.look || 0) - dt);
        continue;
      }
      if (d < 62 && sp < 150) {
        if (q.pig || q.date) {
          me.pax.splice(i, 1);
          if (q.date) {
            const mm = q.m;
            setTimeout(() => rideArrived(mm), 60);
          } else pigDelivered();
          continue;
        }
        // Tip: up to 50% of the fare, shrinking to 0 as the ride time q.t reaches the estimate q.est.
        let bonus = Math.round(q.fare * 0.5 * Math.max(0, 1 - q.t / q.est));
        let fare = q.fare - (q.paid || 0),
          note = '';
        // a finished tour: a tip for each photo stop
        if (q.route) {
          const x = Math.round(q.fare * (q.honey ? 0.12 : 0.08) * (q.sights || 0));
          bonus += x;
          note = _t(' (tour {0})', x);
        }
        if (q.trait === 'drunk' && q.sick) {
          fare = Math.round(fare / 2);
          bonus = 0;
        } else if (q.trait === 'talker' && (q.rough || 0) < 25) {
          const x = Math.round(q.fare * 0.3);
          bonus += x;
          note = _t(' (conversation {0})', x);
        } else if (q.trait === 'vip') {
          if ((q.rough || 0) < 25 && !q.failed) {
            const x = Math.round(q.fare * palaceTip(q));
            bonus += x;
            note = _t(' (the official is pleased {0})', x);
            S.favor++;
            toast(
              S.favor >= PALACE_TOTAL
                ? _t('The Palace is pleased. That was the last job.')
                : S.favor === PALACE_JOBS && !S.limoGiven
                  ? _t('The Palace is pleased. Go and see the secretary at the gate.')
                  : _t('Favour {0} of {1} for the Palace.', S.favor, S.limoGiven ? PALACE_TOTAL : PALACE_JOBS),
              'good'
            );
          } else {
            fare = Math.round(fare / 2);
            bonus = 0;
            note = _t(' (the official is not pleased)');
            toast(_t('The official is not pleased. That ride does not count.'), 'warn');
          }
        } else if (q.trait === 'informer') {
          const x = Math.round(q.fare * 0.35);
          bonus += x;
          note = _t(' (kept it clean {0})', x);
        }
        // reputation: a known driver gets better tips (see perks() in 27-romance.js)
        if (!(q.trait === 'drunk' && q.sick)) bonus += Math.round(q.fare * perks().tip);
        // an ice cream from the park vendor makes passengers tip 10% more for a while
        if (S.treat > 0) bonus += Math.round(q.fare * 0.1);
        // tourists love a horse carriage and a love wagon
        if (me.stolen && (me.stolen.t === 'cart' || me.stolen.t === 'love'))
          bonus += Math.round(q.fare * (me.stolen.t === 'cart' ? 0.4 : 0.25));
        const tot = fare + bonus;
        S.money += tot;
        S.earned += tot;
        S.delivered++;
        me.pax.splice(i, 1);
        ftxt(
          me.x + rand(-8, 8),
          me.y - 16 - i * 3,
          '+$' + tot + (note || (bonus ? _t(' (tip {0})', bonus) : '')),
          '#ffd166'
        );
        sfxCash();
        spawnPed(q.dest.x, q.dest.y, true);
      }
    }
  }
}
/**
 * Creates a pedestrian at (x, y) walking in a random horizontal direction, and adds it to peds. Keeps peds at 60 or fewer by
 * removing the first one that is not hurt.
 * @param {number} x World x. @param {number} y World y. @param {boolean} [walkAway] Passed by some callers; not used here.
 * @returns {object} The new pedestrian.
 * Uses/changes: peds.
 */
function spawnPed(x, y, walkAway) {
  const p = {
    x,
    y,
    dx: Math.random() < 0.5 ? 1 : -1,
    dy: 0,
    sp: rand(12, 20),
    col: pick(SHIRTS),
    flee: 0,
    ph: Math.random() * 6
  };
  peds.push(p);
  p.rd = Math.random();
  if (peds.length > 60) {
    const k = peds.findIndex(q => !q.st);
    peds.splice(k < 0 ? 0 : k, 1);
  }
  return p;
}
/**
 * @param {number} tx Tile x. @param {number} ty Tile y.
 * @returns {boolean} True if the tile is inside one of the zoo's fenced pens (including the fence line itself).
 * Uses: PARKS (pk.pens, built in genMap).
 */
function inPen(tx, ty) {
  for (const pk of PARKS)
    if (pk.pens) for (const q of pk.pens) if (tx >= q.x0 && tx <= q.x1 && ty >= q.y0 && ty <= q.y1) return true;
  return false;
}
/**
 * Per-frame update of pedestrians: tops up to 30 around the player (160 to 420 px away, on walkable tiles), removes far ones,
 * moves them along sidewalks, plazas, grass and sand, and makes them run from a fast player car.
 * Hurt pedestrians (p.st) stay still; after 75 s a 'down' one gets up and flees.
 * @param {number} dt Seconds.
 * Uses/changes: peds; reads me.
 */
function updatePeds(dt) {
  // Pedestrians never belong inside a zoo pen (they could not get out through the fence): drop any that are there
  for (let i = peds.length - 1; i >= 0; i--)
    if (inPen(Math.floor(peds[i].x / TS), Math.floor(peds[i].y / TS))) peds.splice(i, 1);
  while (peds.length < 30) {
    let ok = false;
    for (let t = 0; t < 12; t++) {
      const a = Math.random() * 6.28,
        r = rand(160, 420),
        x = me.x + Math.cos(a) * r,
        y = me.y + Math.sin(a) * r,
        tx = Math.floor(x / TS),
        ty = Math.floor(y / TS);
      const tt = tileAt(tx, ty);
      if ((tt === T.SIDE || tt === T.PLAZA || tt === T.GRASS || tt === T.SAND) && !inPen(tx, ty)) {
        const p = spawnPed((tx + 0.5) * TS, (ty + 0.5) * TS);
        const d = pick(DIRS);
        p.dx = d[0];
        p.dy = d[1];
        ok = true;
        break;
      }
    }
    if (!ok) break;
  }
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i];
    if (p.par && !p.st) continue; // dancers of the comparsa are moved by carnivalStep
    if (Math.hypot(p.x - me.x, p.y - me.y) > (p.st ? 1100 : 700)) {
      peds.splice(i, 1);
      continue;
    }
    if (p.st) {
      p.t = (p.t || 0) + dt;
      if (p.st === 'down' && p.t > 75) {
        p.st = null;
        p.flee = 3;
        p.amb = 0;
      }
      continue;
    } /* hurt people lie still until help comes (or get up after a while) */
    if (p.jump > 0) {
      p.jump -= dt;
    }
    // onlookers at a crash stand and stare until the tow truck has gone
    if (p.gawk > S.clock) continue;
    let sp = p.sp;
    if (p.flee > 0) {
      p.flee -= dt;
      sp = 55;
    }
    // flee from fast cars
    const sd = Math.hypot(me.vx, me.vy);
    if (sd > 60 && Math.hypot(p.x - me.x, p.y - me.y) < 34) {
      p.flee = 0.8;
      const d = Math.hypot(p.x - me.x, p.y - me.y) || 1;
      const ax = (p.x - me.x) / d,
        ay = (p.y - me.y) / d;
      if (Math.abs(ax) > Math.abs(ay)) {
        p.dx = Math.sign(ax);
        p.dy = 0;
      } else {
        p.dx = 0;
        p.dy = Math.sign(ay);
      }
    }
    const nx = p.x + p.dx * sp * dt,
      ny = p.y + p.dy * sp * dt,
      tt = tileAt(Math.floor(nx / TS), Math.floor(ny / TS));
    if (tt === T.SIDE || tt === T.PLAZA || tt === T.COBBLE || tt === T.GRASS || tt === T.SAND) {
      p.x = nx;
      p.y = ny;
      if (Math.random() < dt * 0.15) {
        const d = pick(DIRS);
        const t2 = tileAt(Math.floor((p.x + d[0] * 10) / TS), Math.floor((p.y + d[1] * 10) / TS));
        if (t2 === T.SIDE || t2 === T.PLAZA || t2 === T.GRASS || t2 === T.SAND) {
          p.dx = d[0];
          p.dy = d[1];
        }
      }
    } else {
      const opts = DIRS.filter(d => {
        const t2 = tileAt(Math.floor((p.x + d[0] * 10) / TS), Math.floor((p.y + d[1] * 10) / TS));
        return t2 === T.SIDE || t2 === T.PLAZA || t2 === T.GRASS || t2 === T.SAND;
      });
      if (opts.length) {
        const d = pick(opts);
        p.dx = d[0];
        p.dy = d[1];
      } else {
        p.dx *= -1;
        p.dy *= -1;
      }
    }
  }
}

/**
 * True while the player drives a love wagon on the road (not walking).
 * Uses: me.stolen, S.mode, S.foot.
 */
const loveOn = () => !!(me.stolen && me.stolen.t === 'love') && S.mode === 'play' && !S.foot;
/**
 * A trail of hearts behind the love wagon while it moves.
 * @param {number} dt Seconds. Uses/changes: S.heartT, fx.
 */
function loveTrail(dt) {
  if (!loveOn() || Math.hypot(me.vx, me.vy) < 25) return;
  S.heartT = (S.heartT || 0) - dt;
  if (S.heartT > 0) return;
  S.heartT = 0.28;
  fx.push({
    k: 'text',
    x: me.x - Math.cos(me.a) * 16 + rand(-4, 4),
    y: me.y - Math.sin(me.a) * 16 + rand(-4, 4),
    vy: -14,
    life: 0,
    max: 1.1,
    txt: '♥',
    col: '#ff6aa0'
  });
}
/**
 * The love wagon's honk: a burst of hearts, and up to four people nearby swoon and throw a few pesos (each person only once every
 * two minutes).
 * Uses/changes: fx, peds (p.fan), S.money.
 */
function loveHonk() {
  if (!loveOn()) return;
  for (let k = 0; k < 6; k++)
    fx.push({
      k: 'text',
      x: me.x + rand(-14, 14),
      y: me.y - 8,
      vy: rand(-30, -14),
      life: 0,
      max: 1.3,
      txt: '♥',
      col: pick(['#ff6aa0', '#ff9ecb', '#ff4d6d'])
    });
  let n = 0;
  for (const p of peds) {
    if (n >= 4 || (p.fan || 0) > S.clock || Math.hypot(p.x - me.x, p.y - me.y) > 110) continue;
    p.fan = S.clock + 120;
    n++;
    const t = ri(2, 6);
    S.money += t;
    ftxt(
      p.x,
      p.y - 12,
      pick(['¡Ay, qué lindo!', '¡Viva el amor!', '¡Qué carro!', '¡Mira eso!']) + ' +$' + t,
      '#ff9ecb'
    );
  }
}
