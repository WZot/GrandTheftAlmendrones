// Per-frame HUD: DOM text/bars for money, heat, permit, fuel, seats, radio, prompts, plus the minimap overlay.
// Uses: S, me, cars, NPCS, PROPS and the DOM helper $ from earlier files.
// Called by: toast() from many gameplay files; hud() once per frame from 36-main.js.
/* ==================== HUD ==================== */
// Cached references to HUD DOM elements, looked up once at load.
const el = {
  money: $('money'),
  sub: $('sub'),
  heat: $('heat'),
  permit: $('permit'),
  fleet: $('fleet'),
  brk: $('gEng'),
  brkT: $('brkTxt'),
  fuel: $('gFuel'),
  fuelT: $('fuelTxt'),
  seats: $('seats'),
  tape: $('tape'),
  radio: $('radio'),
  spd: $('spd'),
  eng: $('engname'),
  prompt: $('prompt'),
  jbar: $('jbar').firstElementChild
};
// The five heat-star elements inside #heat, in order.
const heatEls = [...el.heat.children];
// Sets the text of a dash info popup (data-tip) when it has changed; showTip in 34-input.js shows it on hover or click.
const tipSet = (e, t) => {
  if (e && e.dataset.tip !== t) e.dataset.tip = t;
};
/**
 * Shows a short message in the toast stack; at most 4 stay on screen and each removes itself after 3.8 s.
 * @param {string} m Message text (already translated by the caller if needed).
 * @param {string} [k] Extra CSS class, e.g. 'good' or 'warn'.
 */
function toast(m, k) {
  const d = document.createElement('div');
  d.className = 'toast ' + (k || '');
  d.textContent = gloss(m, true);
  const t = $('toasts');
  t.appendChild(d);
  while (t.children.length > 4) t.removeChild(t.firstChild);
  setTimeout(() => d.remove(), 3800);
}
/**
 * Refreshes the whole HUD from game state; called every frame. Does nothing on the title screen.
 * Text blocks that are costly to rebuild (romance line, mission panel, seats, prompt) are only written when the string changed.
 * Also redraws the minimap each frame (and the big map when S.mode is 'map').
 * Uses/changes: reads S, me, cars, paradas, cps, NPCS, PROPS, GAS_Z, GARAGE_Z; caches last strings in S.romh, S.mph, S.hudSeats, S.hudPrompt.
 */
function hud() {
  if (S.mode === 'title') return;
  const h = hourNow(),
    hh = Math.floor(h),
    mm = Math.floor((h - hh) * 60),
    day = 1 + Math.floor((S.startHour + S.clock / 15) / 24);
  el.money.textContent = '$ ' + Math.floor(S.money);
  // District name from the player's x position, with the Malecón (sea wall) taking priority near the south edge.
  const dist = me.x < (6 * P + 4) * TS ? 'Habana Vieja' : me.x < (9 * P + 4) * TS ? 'Centro Habana' : 'Vedado';
  el.sub.textContent = me.y > MCH * TS - 80 ? 'Malecón' : dist;
  // wristwatch: the hour hand turns 30 degrees an hour, the minute hand 6 degrees a minute; the day shows in a small window
  const wt = day + ':' + hh + ':' + mm;
  if (S.wtxt !== wt) {
    S.wtxt = wt;
    $('wh').style.transform = 'rotate(' + (((hh % 12) * 30 + mm * 0.5) | 0) + 'deg)';
    $('wm').style.transform = 'rotate(' + mm * 6 + 'deg)';
    $('wday').textContent = 'DÍA ' + day;
    tipSet(
      $('watch'),
      _t(
        'Day {0}, {1}:{2}. The city lives on a day and night clock.',
        day,
        String(hh).padStart(2, '0'),
        String(mm).padStart(2, '0')
      )
    );
  }
  // Info popups for the dash parts (shown on hover or click by showTip in 34-input.js)
  tipSet($('lFuel'), _t('Fuel warning. It lights up when the tank is low: refuel at a gas station (hold E).'));
  tipSet($('lEng'), _t('Engine warning. The engine is badly worn: patch it at the garage or with duct tape (T).'));
  tipSet($('lHeat'), _t('Police. It lights up while the cops are chasing you.'));
  tipSet($('lPax'), _t('Passengers. It lights up while you have fares aboard.'));
  tipSet($('lcd'), _t('Cash. Earn it with fares, tips and missions.'));
  tipSet($('muteBtn'), _t('Sound on or off (X).'));
  tipSet($('zrock'), _t('Zoom {0}%. Use − and + (or the keys − and =) to see more or less of the city.', ZP));
  // Heat stars: S.heat is fractional, so round up (the 1e-6 avoids a star appearing from float noise).
  const hl = Math.ceil(S.heat - 1e-6);
  heatEls.forEach((b, i) => (b.className = i < hl ? 'on' : ''));
  el.heat.className = S.chasing ? 'chase' : '';
  tipSet(
    el.heat,
    _t(
      'Police attention: {0} of 5 stars. It cools when you lie low. Pulled over: bribe (B) or floor it (F).',
      Math.max(0, hl)
    )
  );
  if (S.permit > 0) {
    el.permit.className = '';
    el.permit.textContent =
      '🪪 ' + Math.floor(S.permit / 60) + ':' + String(Math.floor(S.permit % 60)).padStart(2, '0');
    tipSet(
      el.permit,
      _t(
        'Taxi permit: {0}:{1} left. Without one the police fine you for carrying fares. Renew it at the garage.',
        Math.floor(S.permit / 60),
        String(Math.floor(S.permit % 60)).padStart(2, '0')
      )
    );
  } else {
    // expired: always red, so it is clear why the police hassle you (any passenger counts, a freelancer too)
    el.permit.className = 'bad';
    el.permit.textContent = '🪪 0:00';
    tipSet(
      el.permit,
      me.pax.length
        ? _t(
            'TAXI PERMIT EXPIRED! The police fine you for every passenger, a freelancer too, and chase you if you go on. Renew it at the garage.'
          )
        : _t(
            'Taxi permit expired. Fine while you are empty, but any passenger, a freelancer too, gets you fined. Renew it at the garage.'
          )
    );
  }
  if (S.copWatch) {
    el.permit.className = 'bad';
    el.permit.textContent += '👮';
    tipSet(el.permit, el.permit.dataset.tip + _t(' · 👮 watching: {0}', S.copWatch));
  }
  {
    // Stolen car: its own line with the seconds left until it is no longer hot, and a bar that drains.
    const hl = $('hotline'),
      hot = S.hotT > 0;
    hl.classList.toggle('hidden', !me.stolen || !!me.stolen.owned);
    if (me.stolen && !me.stolen.owned) {
      hl.classList.toggle('hot', hot);
      $('hotTxt').textContent = hot ? '🚨 ' + Math.ceil(S.hotT) + 's' : '🚗 ❄';
      tipSet(
        $('hotline'),
        hot
          ? _t(
              'Stolen car, hot for {0} s. Cops chase it on sight. Hide it in a park, or re-register it at the garage.',
              Math.ceil(S.hotT)
            )
          : _t('Stolen car, cold. Nobody is looking for it now.')
      );
      $('hotBar').firstChild.style.width = (hot ? clamp(S.hotT / hotMax(), 0, 1) * 100 : 0) + '%';
    }
  }
  {
    const e = $('romline'),
      ri2 = repIdx(),
      homes = Object.keys(S.props).length,
      pt = perkText(),
      t = [repTitle(), ri2, Math.floor(S.rep), charisma(), S.cleanDates, homes, pt].join('|');
    // the chip is short (the title) so the row never wraps; its popup explains every value
    if (S.romh !== t) {
      e.textContent = '♥ ' + repTitle();
      tipSet(
        e,
        [
          ri2 < 5
            ? _t(
                'Reputation: {0} ({1} of 6). Next title: {2} at {3} points; you have {4}.',
                repTitle(),
                ri2 + 1,
                REPT[ri2 + 1][1],
                REPT[ri2 + 1][0],
                Math.floor(S.rep)
              )
            : _t('Reputation: {0}, the top title.', repTitle()),
          _t(
            'Charisma {0}: your clothes plus 1 for every 12 reputation points. It helps with love interests.',
            charisma()
          ),
          _t('Clean dates {0} of 10: dates without drama. Ten of them earn an achievement.', S.cleanDates),
          _t('Homes owned: {0}. Each tier of home takes 10% off fines after an arrest.', homes),
          pt
            ? _t('Perks now: {0}. Tips +3% per reputation rank, bribes -10% per love interest who likes you.', pt)
            : _t('No perks yet. Each reputation rank adds 3% to your tips.')
        ].join('\n')
      );
      S.romh = t;
    }
  }
  {
    const ml = missionLines(),
      mp = $('mpanel');
    if (ml) {
      const h = '<b style="color:#ff9f1c">MISSION</b> ' + ml.title + '<br>' + ml.lines.join('<br>');
      if (S.mph !== h) {
        mp.innerHTML = h;
        S.mph = h;
      }
      mp.classList.remove('hidden');
    } else {
      mp.classList.add('hidden');
      S.mph = '';
    }
  }
  const fn = S.fleetN();
  el.fleet.textContent = '🚕 ' + (fn + 1) + '/5';
  tipSet(
    el.fleet,
    _t(
      'Almendrones owned: {0} of 5. Fleet income so far: +${1}. Buy more at the garage.',
      fn + 1,
      Math.floor(S.fleetEarn)
    )
  );
  {
    const hp = clamp(100 - me.brk, 0, 100);
    el.brk.style.setProperty('--p', (hp / 100).toFixed(3));
    // Hue 0..120 (red to green) follows remaining engine health.
    el.brk.style.setProperty('--c', 'hsl(' + Math.round(hp * 1.2) + ',72%,52%)');
    el.brkT.textContent = Math.ceil(hp) + '%';
  }
  {
    // a horse carriage has stamina instead of engine health, and grass instead of fuel
    const hz = isHorse();
    if (S.hudHorse !== hz) {
      S.hudHorse = hz;
      $('gEngL').textContent = hz ? _t('STAMINA') : 'ENGINE';
      $('gFuelL').textContent = hz ? _t('GRASS') : 'FUEL';
    }
  }
  // a dial blinks red when its level is low: fuel (or grass) under 15, engine health (or stamina) under 25
  el.brk.classList.toggle('low', 100 - me.brk < 25);
  el.fuel.classList.toggle('low', me.fuel < 15);
  el.fuel.style.setProperty('--p', (clamp(me.fuel, 0, 100) / 100).toFixed(3));
  el.fuelT.textContent = Math.floor(me.fuel) + '%';
  let sh = '';
  const cap = capacity();
  for (let i = 0; i < 8; i++) {
    const p = me.pax[i];
    if (p) {
      const tn = p.trait ? ' · ' + _t(TRAIT_NAME[p.trait]) : '';
      sh +=
        '<div class="seat" style="background:' +
        p.col +
        '" title="' +
        p.dest.name +
        tn +
        '">' +
        (p.trait ? TRAIT_ICON[p.trait] : p.route ? '📷' + (p.leg + 1) + '/3 ' : '') +
        '$' +
        p.fare +
        '</div>';
    } else if (i < cap) sh += '<div class="seat free"></div>';
    else sh += '<div class="seat lock"></div>';
  }
  if (S.hudSeats !== sh) {
    el.seats.innerHTML = sh;
    S.hudSeats = sh;
  }
  el.tape.textContent = _t(
    'Duct tape ×{0} [T]{1}{2}',
    me.tape,
    me.pax.length ? _t(' · next: {0}', me.pax[0].dest.name) : '',
    (S.buff > 0 ? ' · ☕ ' + Math.ceil(S.buff) + 's' : '') + (S.treat > 0 ? ' · 🍦 ' + Math.ceil(S.treat) + 's' : '')
  );
  const st = STATIONS[S.station];
  let r = '📻 <b>' + st.name + '</b> [R]';
  if (S.ticker)
    r += '<br>' + S.ticker.es + (LANG === 'es' ? '' : ' <span style="color:#8fb">(' + S.ticker.en + ')</span>');
  el.radio.innerHTML = r;
  el.spd.innerHTML = Math.round(Math.hypot(me.vx, me.vy) * 0.32) + '<small> km/h</small>';
  // the ring round the speedometer fills with the speed, up to the engine's top speed
  $('br').style.setProperty('--p', clamp(Math.hypot(me.vx, me.vy) / ENG[me.engine].maxV, 0, 1).toFixed(3));
  {
    // warning lamps behind the plexiglass: low fuel (grass for a horse), weak engine (tired horse), police after you, passengers on board
    const hz = isHorse();
    $('lFuel').textContent = hz ? '🌾' : '⛽';
    $('lEng').textContent = hz ? '💤' : '🔧';
    $('lFuel').classList.toggle('on', me.fuel < 15);
    $('lEng').classList.toggle('on', 100 - me.brk < 25);
    $('lHeat').classList.toggle('on', !!S.chasing);
    $('lPax').classList.toggle('on', me.pax.length > 0);
    // compass: heading letter, and a pointer to the waypoint (or the first passenger's stop) relative to the way the car faces
    const hd = ((((me.a * 180) / Math.PI + 90) % 360) + 360) % 360,
      tg = S.wps[0] || (me.pax[0] && me.pax[0].dest) || null,
      na = $('navA');
    $('navH').textContent = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(hd / 45) % 8];
    na.classList.toggle('off', !tg);
    tipSet(
      $('nav'),
      tg
        ? _t('Compass and distance in metres. The arrow points at: {0}.', S.wps[0] ? S.wps[0].label : tg.name)
        : _t('Compass. Set a waypoint on the map (M) or pick up a fare and the arrow shows the way.')
    );
    if (tg) {
      const ang = Math.atan2(tg.y - me.y, tg.x - me.x) - me.a;
      na.firstChild.style.transform = 'rotate(' + ((ang * 180) / Math.PI + 90).toFixed(0) + 'deg)';
      $('navD').textContent = Math.round(Math.hypot(tg.x - me.x, tg.y - me.y) / 6) + ' m';
    } else $('navD').textContent = '–';
  }
  // the speedometer's numerals follow the engine's top speed (km/h), rounded to 5
  {
    const mx = Math.round((ENG[me.engine].maxV * 0.32) / 5) * 5;
    if (S.hudMax !== mx) {
      S.hudMax = mx;
      for (let i = 0; i < 5; i++) $('sn' + i).textContent = Math.round((mx * i) / 4 / 5) * 5;
    }
  }
  el.eng.textContent = isHorse() ? modelName('cart') : ENG[me.engine].n + (me.up.bench ? ' · 8 seats' : '');
  let pr = S.zone && S.mode === 'play' ? S.zone.t : '';
  if (
    !pr &&
    S.mode === 'play' &&
    me.pax.some(p => Math.hypot(me.x - p.dest.x, me.y - p.dest.y) < 100 && Math.hypot(me.vx, me.vy) > 150)
  )
    pr = 'Slow down to drop off!';
  if (S.hudPrompt !== pr) {
    S.hudPrompt = pr;
    el.prompt.textContent = pr;
    el.prompt.classList.toggle('hidden', !pr);
  }
  const stalled = !!me.stall && S.mode === 'play';
  $('jump').classList.toggle('hidden', !stalled);
  if (stalled) el.jbar.style.width = Math.round(me.stall.prog * 100) + '%';
  // Minimap: miniBase is the pre-rendered map; dots are drawn on top at 1 pixel per tile (world pixels / TS).
  // minimap
  if (S.mode === 'map') drawMap();
  mg.drawImage(miniBase, 0, 0);
  const mx = x => x / TS,
    my = y => y / TS;
  paradas.forEach(p => {
    if (p.q.length) {
      mg.fillStyle = p.q.some(q => q.trait === 'free') ? '#b6ff3d' : '#ffd166';
      mg.fillRect(Math.floor(mx(p.x)) - 1, Math.floor(my(p.y)) - 1, 3, 3);
    }
  });
  new Set(me.pax.map(p => p.dest)).forEach(d => {
    mg.fillStyle = '#33e0ff';
    mg.fillRect(Math.floor(mx(d.x)) - 2, Math.floor(my(d.y)) - 2, 4, 4);
  });
  cps.forEach(c => {
    mg.fillStyle = '#ff4d4d';
    mg.fillRect(Math.floor(mx(c.x)) - 2, Math.floor(my(c.y)) - 2, 4, 4);
  });
  cars.forEach(c => {
    if (c.kind === 'cop' && c.state === 'chase') {
      mg.fillStyle = Math.floor(S.anim * 6) % 2 ? '#ff3030' : '#3070ff';
      mg.fillRect(Math.floor(mx(c.x)) - 1, Math.floor(my(c.y)) - 1, 3, 3);
    } else if (c.kind === 'fleet') {
      mg.fillStyle = '#2ec4b6';
      mg.fillRect(Math.floor(mx(c.x)), Math.floor(my(c.y)), 2, 2);
    }
  });
  if (S.mission && S.mission.id === 'wifi' && S.mission.d.spots) {
    const w = S.mission.d.spots[S.mission.d.live];
    mg.fillStyle = '#33ffb0';
    mg.fillRect(Math.floor(mx(w.x)) - 2, Math.floor(my(w.y)) - 2, 5, 5);
  }
  S.mpts.forEach(p => {
    if (p.hidden) return;
    mg.fillStyle = '#b388ff';
    mg.fillRect(Math.floor(mx(p.x)) - 2, Math.floor(my(p.y)) - 2, 5, 5);
  });
  NPCS.forEach(n => {
    if (n.type === 'giver' && !S.done[n.mid] && !S.mission) {
      mg.fillStyle = '#ffd166';
      mg.fillRect(Math.floor(mx(n.x)) - 1, Math.floor(my(n.y)) - 2, 3, 5);
    }
  });
  mamaList().forEach(m => {
    mg.fillStyle = '#ff4fd8';
    mg.fillRect(Math.floor(mx(m.x)) - 1, Math.floor(my(m.y)) - 1, 3, 3);
  });
  PROPS.forEach(p => {
    mg.fillStyle = S.props[p.id] ? '#5aa0ff' : '#ff7a7a';
    mg.fillRect(Math.floor(mx(p.x)) - 1, Math.floor(my(p.y)) - 1, 3, 3);
  });
  S.wps.forEach(w => {
    mg.fillStyle = '#ff4fd8';
    mg.fillRect(Math.floor(mx(w.x)) - 2, Math.floor(my(w.y)) - 2, 5, 5);
  });
  GAS_Z.forEach(z => {
    mg.fillStyle = S.shortage > 0 ? '#ff4d6d' : '#ff7aa2';
    mg.fillRect(Math.floor(mx(z.x)) - 1, Math.floor(my(z.y)) - 1, 3, 3);
  });
  mg.fillStyle = '#fff';
  mg.fillRect(Math.floor(mx(me.x)) - 1, Math.floor(my(me.y)) - 1, 3, 3);
  mg.fillStyle = '#ff7aa2';
  mg.fillRect(Math.floor(mx(me.x)), Math.floor(my(me.y)), 1, 1);
  mg.fillStyle = '#ffd166';
  mg.fillRect(Math.floor(mx(GARAGE_Z.x)) - 1, Math.floor(my(GARAGE_Z.y)) - 1, 3, 3);
}
