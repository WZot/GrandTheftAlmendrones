/* ==================== heat, checkpoints, news ==================== */
// Police pressure: pull-over dialog (bribe or flee), arrest and jail, heat cooling and backup,
// checkpoints, and the radio news / fuel shortage events.
// Depends on: S, me, cars, cps, STATIONS (21-audio.js), showTalk-style DOM dialogs, toast, sfx*.
// Called from: 31-update.js (updateHeat, updateCheckpoints, updateNews), 14-ai-cars.js (openPull),
// 34-input.js (bribe, floorIt), 36-main.js (bust, drawJail, jailEnd), 26-animals.js and 21-audio.js (bulletin, speak).
/**
 * Stops the player at a police pull-over and opens the bribe / flee dialog.
 * Bribe price rises with heat and passenger count. Sets a countdown S.pullT (12 s, or 3 s if the player cannot pay and is stalled or out of fuel); 36-main.js ticks it and calls bust() at zero.
 * @param {string} why - reason shown in the dialog
 * @param {string} src - where the stop came from (for example "cp" for a checkpoint), stored in S.pullSrc
 * Uses/changes: S (mode, heat, money, pullCost, pullSrc, pullT, pullImmune), me (vx, vy dampened), DOM
 */
function openPull(why, src) {
  if (S.mode !== 'play' || S.pullImmune > 0) return;
  const hh = Math.max(0, S.heat),
    base = Math.round(15 + 10 * hh + 6 * hh * hh + me.pax.length * 4),
    disc = perks().bribe,
    cost = Math.max(1, Math.round(base * (1 - disc) * (S.cigar ? 0.5 : 1)));
  const cigarUsed = !!S.cigar;
  S.cigar = 0;
  S.pullCost = cost;
  S.mode = 'pull';
  S.pullSrc = src;
  $('pullWhy').textContent = why;
  $('pullTxt').innerHTML =
    _t('"Documentos, compañero. Ay, qué problema… tal vez podemos <i>resolverlo</i>."') +
    '<br><br>' +
    _t('Bribe price: <b style="color:var(--yel)">${0}</b> (you have ${1})', cost, Math.floor(S.money)) +
    (disc > 0
      ? '<br><small>' + _t('Friends at the station: -{0}% on the price.', Math.round(disc * 100)) + '</small>'
      : '') +
    (cigarUsed ? '<br><small>' + VL('🚬 El tabaco ayudó: mitad de precio.', '🚬 The cigar helped: half price.') + '</small>' : '');
  $('bribeBtn').disabled = S.money < cost;
  // short fuse when the player can neither pay nor drive away
  S.pullT = S.money < cost && !S.foot && (me.stall || me.fuel <= 0) ? 3 : 12;
  $('pullTxt').innerHTML += '<br><b id="pullTm" style="color:#ff4d6d"></b>';
  $('pull').classList.remove('hidden');
  me.vx *= 0.2;
  me.vy *= 0.2;
}
/**
 * Closes the pull-over dialog and gives 6 s of immunity (S.pullImmune) from new pull-overs. Resets every car's "near" counter.
 * Uses/changes: S.mode, S.pullImmune, cars, DOM
 */
function closePull() {
  S.pullImmune = 6;
  cars.forEach(c => {
    c.near = 0;
  });
  $('pull').classList.add('hidden');
  S.mode = 'play';
}
/**
 * B key in the pull-over dialog: pays the bribe, clears heat, calms all cops and marks every checkpoint done. Starts a 30 s bribe cooldown (S.bribeCd).
 * Uses/changes: S (money, heat, bribeCd), cars, cps
 */
function bribe() {
  if (S.mode !== 'pull' || S.money < S.pullCost) return;
  S.money -= S.pullCost;
  S.heat = 0;
  S.bribeCd = 30;
  cars.forEach(c => {
    if (c.kind === 'cop') {
      c.state = 'patrol';
      c.near = 0;
    }
  });
  cps.forEach(c => (c.done = true));
  closePull();
  toast(_t('Todo en orden, compañero. (-${0})', S.pullCost), 'good');
  sfxCash();
}
/**
 * F key in the pull-over dialog: tries to flee. Fails (arrest) when out of fuel, or 50% of the time with a stalled engine.
 * Otherwise raises heat, stuns cops within 160 px for 1.8 s and gives the car a forward kick.
 * Uses/changes: S.heat, me (vx, vy, stall, brk), cars, cps
 */
function floorIt() {
  if (S.mode !== 'pull') return;
  if (!S.foot && (me.fuel <= 0 || (me.stall && Math.random() < 0.5))) {
    bust(me.fuel <= 0 ? 'No fuel: could not flee' : 'Engine dead: could not flee');
    return;
  }
  S.heat = Math.min(5, Math.max(S.heat, 1) + 1.2);
  cars.forEach(c => {
    if (c.kind === 'cop' && Math.hypot(c.x - ACT().x, c.y - ACT().y) < 160) c.stun = 1.8;
  });
  cps.forEach(c => (c.done = true));
  if (S.foot) {
    // on foot: no engine to start, no kick; the 6 s without pull-overs after closePull is the head start
    closePull();
    toast(_t('¡Corre! Cops on your tail.'), 'warn');
    return;
  }
  if (me.stall) {
    me.stall = null;
    me.brk = 60;
    toast(_t('Push-start! Engine limping back.'), 'good');
  }
  me.vx += Math.cos(me.a) * 90;
  me.vy += Math.sin(me.a) * 90;
  closePull();
  toast(_t('¡A TODA MÁQUINA! Cops on your tail.'), 'warn');
}
/**
 * Arrests the player: closes open dialogs, takes a fine (30% of money, max $400), starts the jail scene (S.jail, drawn by drawJail), resets heat and cops, fails pig/romance missions, drops passengers and costs 3 reputation.
 * @param {string} why - reason shown on the arrest screen
 * Uses/changes: S (money, jails, jail, heat, chasing, date, mission, foot, mode), me (pax, vx, vy), cars, cps, DOM
 */
function bust(why) {
  if (S.mode === 'jail') return;
  ['pull', 'talk', 'jump', 'dance'].forEach(id => {
    const e = $(id);
    e && e.classList.add('hidden');
  });
  const fine = Math.floor(Math.min(Math.floor(S.money * 0.3), 400) * (1 - perks().fine));
  S.money -= fine;
  S.jails = (S.jails || 0) + 1;
  S.jail = {t: 0, why, fine, days: ri(3, 8), station: S.station};
  S.heat = 0;
  S.chasing = 0;
  cars.forEach(c => {
    if (c.kind === 'cop') {
      c.state = 'patrol';
      c.near = 0;
    }
  });
  cps.forEach(c => (c.done = true));
  S.date = null;
  if (S.mission && (S.mission.id === 'pig' || S.mission.id === 'rom')) failMission('You were arrested.');
  me.pax = [];
  me.vx = me.vy = 0;
  S.foot = null;
  S.mode = 'jail';
  $('jail').classList.remove('hidden');
  if (window.__addRep) window.__addRep(-3);
  sfxCrash(80);
}
/**
 * Ends the jail scene: loses the stolen car, puts the player back at the garage with at least 40 fuel and 12 s of pull-over immunity, advances the clock by 8 game hours and returns to play.
 * Uses/changes: me, S (heat, pullImmune, clock, station, intr, newsTimer, cam, mode), cars, cps, DOM
 */
function jailEnd() {
  dropStolen();
  $('jail').classList.add('hidden');
  Object.assign(me, {x: GARAGE_Z.x, y: GARAGE_Z.y, a: Math.PI / 2, vx: 0, vy: 0, stall: null, brk: 0, pax: []});
  me.fuel = Math.max(me.fuel, 40);
  S.heat = 0;
  S.pullImmune = 12;
  cps.length = 0;
  cars.forEach(c => {
    if (c.kind === 'cop') {
      c.state = 'patrol';
      c.near = 0;
    }
  });
  // S.clock is in seconds, 15 s per game hour (see hourNow), so this skips 8 game hours
  S.clock += 15 * 8;
  if (S.jail.station >= 0 && S.jail.station < STATIONS.length) S.station = S.jail.station;
  S.intr = 0;
  S.newsTimer = Math.max(S.newsTimer, 25);
  S.cam.x = me.x;
  S.cam.y = me.y;
  S.mode = 'play';
  toast(
    _p(
      S.jail.days,
      'Released after {0} day. Chicho kept your car safe. (-${1})',
      'Released after {0} days. Chicho kept your car safe. (-${1})',
      S.jail.fine
    ),
    'warn'
  );
}
/**
 * Draws the three-part arrest cutscene to the #jcv canvas (320x180) from S.jail.t: patrol car and ¡ARRESTADO! (0 to 1.8 s), the cell with a day counter (to 5.6 s), then release. 36-main.js calls jailEnd after 6.8 s.
 * Uses/changes: reads S.jail, UIF
 */
function drawJail() {
  const c = $('jcv').getContext('2d'),
    J = S.jail,
    t = J.t;
  c.imageSmoothingEnabled = false;
  const R = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  c.textAlign = 'center';
  if (t < 1.8) {
    R(0, 0, 320, 180, '#0b0d1a');
    R(0, 120, 320, 60, '#2a2a33');
    for (let i = 0; i < 8; i++) R(i * 44 + 10, 148, 24, 3, '#777');
    const fl = Math.floor(t * 7) % 2;
    R(0, 0, 160, 180, fl ? 'rgba(255,40,60,.22)' : 'rgba(0,0,0,0)');
    R(160, 0, 160, 180, fl ? 'rgba(0,0,0,0)' : 'rgba(50,90,255,.22)');
    const cx = 190 + Math.max(0, 1 - t * 1.5) * 120;
    R(cx - 50, 110, 100, 34, '#e8e6dc');
    R(cx - 36, 98, 70, 16, '#cfd3d8');
    R(cx - 30, 100, 26, 11, '#8ab4d8');
    R(cx + 4, 100, 26, 11, '#8ab4d8');
    R(cx - 50, 126, 100, 6, '#2a4fa0');
    R(cx - 40, 142, 16, 10, '#111');
    R(cx + 24, 142, 16, 10, '#111');
    R(cx - 14, 92, 28, 6, fl ? '#ff3a3a' : '#3a6aff');
    R(30, 118, 64, 28, '#b9573c');
    R(44, 106, 36, 14, '#8a3f2c');
    R(48, 108, 12, 9, '#8ab4d8');
    R(64, 108, 12, 9, '#8ab4d8');
    R(38, 142, 12, 10, '#111');
    R(76, 142, 12, 10, '#111');
    R(120, 92, 8, 22, '#2a4fa0');
    R(121, 84, 6, 8, '#d9a066');
    R(120, 82, 8, 3, '#222');
    R(128, 98, 10, 3, '#2a4fa0');
    c.font = '500 18px ' + UIF;
    c.fillStyle = '#fff';
    c.fillText('¡ARRESTADO!', 160 + (Math.random() - 0.5) * 3, 36 + (Math.random() - 0.5) * 3);
    c.font = '500 10px ' + UIF;
    c.fillText(J.why, 160, 54);
  } else if (t < 5.6) {
    const u = t - 1.8,
      bars = Math.min(1, u / 0.6);
    R(0, 0, 320, 180, '#4b4b52');
    for (let y = 0; y < 180; y += 12) for (let x = ((y / 12) % 2) * 16; x < 320; x += 32) R(x, y, 30, 10, '#575760');
    R(0, 150, 320, 30, '#2c2c32');
    R(20, 118, 70, 22, '#6a5a48');
    R(20, 112, 70, 8, '#d8d0b8');
    R(220, 20, 60, 50, '#0b1530');
    R(236, 32, 8, 8, '#fff6c0');
    for (let i = 0; i < 4; i++) R(222 + i * 14, 20, 3, 50, '#222');
    const days = Math.min(J.days, Math.floor((u / 3.6) * J.days) + 1);
    for (let i = 0; i < days; i++) R(100 + (i % 5) * 8 + Math.floor(i / 5) * 50, 40, 2, 16, '#e8e0c8');
    const px = 120 + Math.abs(Math.sin(u * 0.9)) * 90,
      bob = Math.round(Math.sin(u * 8) * 1.5);
    for (let k = 0; k < 4; k++) R(px - 6, 106 + k * 5 + bob, 14, 3, k % 2 ? '#f4f0e0' : '#222');
    R(px - 4, 92 + bob, 10, 12, '#d9a066');
    R(px - 5, 90 + bob, 12, 4, '#222');
    R(px - 6, 126 + bob, 14, 1, '#222');
    const st = Math.floor(u * 4) % 2;
    for (let k = 0; k < 3; k++) {
      R(px - 5, 127 + k * 5 + bob, 5, 3, k % 2 ? '#f4f0e0' : '#222');
      R(px + 2, 127 + k * 5 + bob, 5, 3, k % 2 ? '#f4f0e0' : '#222');
    }
    R(px - 7, 142 + bob + st, 7, 5, '#8a5a2c');
    R(px + 1, 142 + bob - st + 1, 7, 5, '#8a5a2c');
    R(px - 7, 142 + bob + st, 7, 1, '#c58a4a');
    R(px + 1, 143 + bob - st, 7, 1, '#c58a4a');
    c.fillStyle = '#222';
    for (let x = 0; x < 320; x += 20) c.fillRect(x + 8, 0, 5, (bars * 162) | 0);
    R(0, (bars * 162 - 4) | 0, 320, 6, '#333');
    c.font = '500 14px ' + UIF;
    c.fillStyle = '#ffd166';
    c.fillText('DÍA ' + days + ' / ' + J.days, 160, 22);
    c.font = '500 10px ' + UIF;
    c.fillStyle = '#fff';
    c.fillText(_t('Multa: ${0} · vuelves al garaje de Chicho', J.fine), 160, 172);
  } else {
    const u = t - 5.6;
    R(0, 0, 320, 180, '#1a1a22');
    R(130, 30, 60, 120, '#ffe9a0');
    R(130, 30, 60, 120, 'rgba(255,255,255,' + (0.2 + 0.3 * Math.sin(u * 6)) + ')');
    R(150, 100, 20, 40, '#222');
    c.font = '500 20px ' + UIF;
    c.fillStyle = '#7bd88f';
    c.fillText('¡LIBRE!', 160, 24);
    c.font = '500 10px ' + UIF;
    c.fillStyle = '#fff';
    c.fillText('Te sueltan… y te tiran las llaves del almendrón.', 160, 172);
  }
}
/**
 * Per-frame heat logic. Counts chasing cops, cools heat when none is within 380 px, and handles "lying low" (standing still without passengers for 2.5 s cools faster and makes distant cops lose track). At heat 2 or more it calls backup: promotes a nearby patrol cop or spawns a new one. At zero heat it removes surplus distant cops.
 * @param {number} dt - frame time in seconds
 * Uses/changes: S (heat, chasing, lowT, lowW, copCD), cars, me
 */
function updateHeat(dt) {
  let chasing = 0,
    near = false;
  cars.forEach(c => {
    if (c.kind === 'cop' && c.state === 'chase') {
      chasing++;
      if (Math.hypot(c.x - ACT().x, c.y - ACT().y) < 380) near = true;
    }
  });
  S.chasing = chasing;
  if (S.heliSees) near = true; // the helicopter keeps the trail: no cooling, no lying low
  if (!near && S.heat > 0) S.heat = Math.max(0, S.heat - 0.1 * dt);
  {
    // "lying low": nearly stopped (speed < 16), no passengers, no cop chasing within 380 px
    const still = actSpeed() < 16 && me.pax.length === 0 && !near;
    S.lowT = still ? (S.lowT || 0) + dt : 0;
    if (S.lowT > 2.5 && (S.heat > 0 || chasing > 0)) {
      S.heat = Math.max(0, S.heat - 0.45 * dt);
      cars.forEach(c => {
        if (c.kind === 'cop' && c.state === 'chase' && Math.hypot(c.x - ACT().x, c.y - ACT().y) > 110) c.lost += dt * 3;
      });
      if (!S.lowW) {
        S.lowW = 1;
        toast(_t('Lying low… the cops are losing interest. Stay put, no passengers.'), 'good');
      }
    }
    if (!still) S.lowW = 0;
  }
  // The army: while a stolen government limousine is hot (or the heat is 4 or more) the heat stays at 3 or more and up to two
  // army trucks join the chase. They leave when it has cooled.
  const milOn = (me.stolen && me.stolen.t === 'limo' && S.hotT > 0 && !S.foot) || S.heat >= 4;
  if (me.stolen && me.stolen.t === 'limo' && S.hotT > 0 && !S.foot) S.heat = Math.max(S.heat, 3);
  S.milOn = milOn;
  if (milOn) {
    S.milCD = (S.milCD || 0) - dt;
    if (S.milCD <= 0 && cars.filter(c => c.mil).length < 2) {
      S.milCD = 9;
      const c = toMil(newCar('cop'));
      if (placeOnRoad(c, 520)) {
        c.state = 'chase';
        cars.push(c);
        toast(_t('¡El ejército! Army trucks are after you.'), 'warn');
      }
    }
  } else
    for (let i = cars.length - 1; i >= 0; i--)
      if (cars[i].mil && Math.hypot(cars[i].x - ACT().x, cars[i].y - ACT().y) > 500) cars.splice(i, 1);
  // at heat 2+, keep 2 + floor(heat) cops chasing: promote a patrol cop within 700 px, else spawn one (cap 5 + floor(heat))
  // backup
  if (S.heat >= 2) {
    S.copCD -= dt;
    const want = 2 + Math.floor(S.heat);
    if (chasing < want && S.copCD <= 0) {
      S.copCD = 4;
      const free = cars.filter(
        c => c.kind === 'cop' && c.state === 'patrol' && Math.hypot(c.x - ACT().x, c.y - ACT().y) < 700
      )[0];
      if (free) {
        free.state = 'chase';
        free.lost = 0;
      } else if (cars.filter(c => c.kind === 'cop').length < 5 + Math.floor(S.heat)) {
        const c = newCar('cop');
        if (placeOnRoad(c, 420)) {
          c.state = 'chase';
          cars.push(c);
          toast(_t('¡Refuerzos! More Ladas incoming.'), 'warn');
        }
      }
    }
  } else if (S.heat <= 0) {
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i];
      if (
        c.kind === 'cop' &&
        cars.filter(x => x.kind === 'cop').length > 5 &&
        Math.hypot(c.x - ACT().x, c.y - ACT().y) > 500
      )
        cars.splice(i, 1);
    }
  }
}
/**
 * Street-corner name for the intersection grid cell (i, j), for example for checkpoint announcements.
 * @param {number} i - vertical-street index (0 to BX)
 * @param {number} j - horizontal-street index (0 to BY)
 * @returns {string} "<horizontal street> y <vertical street>"
 */
function intersectionName(i, j) {
  return HST[j] + ' y ' + VST[i];
}
/**
 * Places a police checkpoint on a random road intersection at least 300 px from the player (up to 12 tries, at most 2 active). Lasts 75 s, trigger radius 58 px.
 * @param {boolean} announce - also broadcast a news bulletin
 * Uses/changes: cps, me
 */
function spawnCheckpoint(announce) {
  if (cps.length >= 2) return;
  for (let t = 0; t < 12; t++) {
    const i = ri(0, BX),
      j = ri(0, BY);
    if (tileAt(i * P + 2, j * P + 2) !== T.ROAD) continue;
    if (Math.hypot(NX(i) - me.x, NY(j) - me.y) < 300) continue;
    const cp = {x: NX(i), y: NY(j), i, j, t: 75, r: 58, done: false, name: intersectionName(i, j)};
    cps.push(cp);
    if (announce)
      bulletin(
        _t('Atención conductores: inspectores en control en {0}.', cp.name),
        _t('Checkpoint reported at {0}', cp.name),
        true
      );
    return;
  }
}
/**
 * Per-frame checkpoint logic: spawns a new one every 35 to 60 s, expires old ones, and when the player drives inside one either opens a pull-over (no permit with passengers, or more than 6 passengers) or waves the player through.
 * @param {number} dt - frame time in seconds
 * Uses/changes: S (cpTimer, mode, permit), cps, me
 */
function updateCheckpoints(dt) {
  S.cpTimer -= dt;
  if (S.cpTimer <= 0) {
    S.cpTimer = rand(35, 60);
    spawnCheckpoint(true);
  }
  for (let i = cps.length - 1; i >= 0; i--) {
    const c = cps[i];
    c.t -= dt;
    if (c.t <= 0) {
      cps.splice(i, 1);
      continue;
    }
    if (!c.done && S.mode === 'play' && Math.hypot(me.x - c.x, me.y - c.y) < c.r) {
      if (NOPERM()) openPull('Checkpoint: no taxi permit', 'cp');
      else if (me.pax.length > 6) openPull(_t('Checkpoint: overloaded ({0} pax)', me.pax.length), 'cp');
      else {
        c.done = true;
        toast(
          S.permit <= 0
            ? 'Inspector waves you through. No passengers, no problem.'
            : 'Inspector waves you through. Permit OK.',
          'good'
        );
      }
    }
  }
}
// Radio news items as [Spanish, English] pairs, picked at random by updateNews.
const NEWS = [
  ['Se informa de calor intenso en la capital: treinta y cuatro grados.', 'Heat wave: 34°C in the capital.'],
  ['Choque en el Malecón. Se recomienda evitar la zona.', 'Crash on the Malecón. Avoid the area.'],
  ['Recordatorio: los taxistas deben portar su permiso en regla.', 'Reminder: drivers must carry a valid permit.'],
  ['Apagón programado en varios barrios de la ciudad.', 'Scheduled blackout in several neighbourhoods.'],
  [
    'Aviso: un almendrón no es un autobús. Máximo ocho pasajeros.',
    'Notice: an almendrón is not a bus. Max eight passengers.'
  ],
  ['Se avecina lluvia en el litoral norte.', 'Rain expected on the north coast.']
];
/**
 * Per-frame news timer. Every 28 to 50 s sends a bulletin: 30% chance of a 75 s fuel shortage (if none is active), otherwise a random item from NEWS.
 * @param {number} dt - frame time in seconds
 * Uses/changes: S (intr, newsTimer, shortage, station)
 */
function updateNews(dt) {
  if (S.intr > 0) S.intr -= dt;
  S.newsTimer -= dt;
  if (S.newsTimer <= 0) {
    S.newsTimer = rand(28, 50);
    if (Math.random() < 0.3 && S.shortage <= 0) {
      S.shortage = 75;
      bulletin(
        'Informan escasez de combustible. Las gasolineras cerrarán temporalmente.',
        'Fuel shortage! Gas stations closed (garage price x2.5).',
        true
      );
      toast(_t('Fuel shortage: gas pumps closed for a bit.'), 'warn');
    } else {
      const n = pick(NEWS);
      bulletin(n[0], n[1], STATIONS[S.station].kind === 'news');
    }
  }
}
/**
 * Shows a news ticker line and reads it aloud. Silent when the radio is off; non-important items only play on the news station.
 * Temporarily ducks the music (S.intr) and plays radio static.
 * @param {string} es - Spanish text (also spoken)
 * @param {string} en - English text for the ticker
 * @param {boolean} important - play on any station
 * Uses/changes: S (ticker, intr, station)
 */
function bulletin(es, en, important) {
  paperLog(es, en);
  if (S.station === 0) return;
  if (!important && STATIONS[S.station].kind !== 'news') return;
  S.ticker = {es, en, t: 9};
  S.intr = 7;
  sfxStatic(1.2);
  speak(es);
}
/**
 * Reads Spanish text aloud with the browser speech synthesis (low pitch, es-ES). Does nothing when muted, voice is off or unsupported.
 * @param {string} t - text to speak
 * Uses/changes: reads MUTE, S.voice
 */
function speak(t) {
  if (MUTE || !S.voice || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'es-ES';
    u.rate = 0.95;
    u.pitch = 0.75;
    u.volume = 0.7;
    speechSynthesis.speak(u);
  } catch (e) {}
}
