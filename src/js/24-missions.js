/* ==================== missions ==================== */
const MD = {
  gas: {
    title: 'La Gran Cacería de Gasolina',
    giver: 'Yoel',
    rew: 110,
    en: 'Find 3 cans of gasoline. Every seller has a different price (you can haggle).',
    es: 'Compadre, mi almendrón está seco… Consígueme tres latas de gasolina. Cada vendedor cobra distinto y todos juran que el suyo es el precio justo.'
  },
  pig: {
    title: 'Operación Chuleta',
    giver: 'Don Ernesto',
    rew: 170,
    en: 'Carry a pig across town without losing it. Keep it calm: no crashes, no drifting.',
    es: 'Hay un cerdo en mi patio que tiene que llegar al otro lado de la ciudad. Vivo y tranquilo. Nada de frenazos, ¿me oyes?'
  },
  blackout: {
    title: 'El Apagón',
    giver: 'Marisel',
    rew: 150,
    en: 'Pick up the package and deliver it before the power comes back on (140 s).',
    es: 'Se fue la luz y tengo un paquete de medicinas que se echa a perder. Llévalo antes de que vuelva la corriente.'
  },
  chicken: {
    title: 'La Gallina Perdida',
    giver: 'Doña Marta',
    rew: 120,
    en: 'Find Fifí the chicken. The whole neighbourhood knows something.',
    es: 'Mi gallina Fifí desapareció. En este barrio todo el mundo sabe algo; pregunta a los vecinos.'
  },
  wifi: {
    title: 'El Robo del Wi-Fi',
    giver: 'Yadiel',
    rew: 140,
    en: 'Find a working hotspot and download 2 GB. It keeps dropping and moving.',
    es: 'Necesito bajar un archivo de dos gigas. Hay una conexión que funciona… cuando le da la gana.'
  },
  party: {
    title: 'La Fiesta de Cumpleaños',
    giver: 'Tía Caridad',
    rew: 180,
    en: 'Get rum, ice, music and food. Everything will go wrong.',
    es: 'Necesito ron, hielo, música y comida para el cumpleaños. Ya verás que todo sale mal.'
  },
  repair: {
    title: 'La Reparación Imposible',
    giver: 'Orestes',
    rew: 160,
    en: 'Fix a fridge with parts from a Soviet washing machine.',
    es: 'Se rompió el refrigerador y solo se arregla con piezas de una lavadora soviética. Búscalas por los patios.'
  }
};
function rsp(minP, maxP) {
  for (let t = 0; t < 300; t++) {
    const p = SPOTS[Math.floor(Math.random() * SPOTS.length)];
    const d = Math.hypot(p.x - me.x, p.y - me.y);
    if (d < minP || d > (maxP || 2800)) continue;
    if (S.mpts.some(m => Math.hypot(m.x - p.x, m.y - p.y) < 140)) continue;
    return p;
  }
  return SPOTS[Math.floor(Math.random() * SPOTS.length)];
}
function mkPt(kind, p, label, extra) {
  const o = Object.assign({kind, x: p.x, y: p.y, label, r: 34}, extra || {});
  o.fn = () => MPT[kind](o);
  S.mpts.push(o);
  return o;
} /* mission point: kind picks the handler in MPT, so it can be saved and rebuilt */
function rmPt(o) {
  const i = S.mpts.indexOf(o);
  if (i >= 0) S.mpts.splice(i, 1);
}
const giverNPC = id => NPCS.find(n => n.mid === id);
const CHICKEN = {
  names: ['Nena la de al lado', 'Chino el de la esquina', 'Abuelo Pepe'],
  lines: [
    '"¿La gallina de Marta? Yo vi algo… pregúntale a Chino, que él lo ve todo."',
    '"¡Ay, asere! Una gallina pasó corriendo. Dicen que Abuelo Pepe le dio maíz."',
    '"Fifí? Está por la zona, escondida. Mira bien, ¡se mueve rápido!"'
  ]
};
const PARTY = {
  rum: ['Rum seller', '"Se me acabó… ¡se me cayó la última botella!"'],
  ice: ['Ice vendor', '"El camión del hielo se descompuso."'],
  music: ['Cassette guy', '"El casete se enredó, hermano."'],
  food: ['Lechón guy', '"Se me quemó el lechón. Pasa por el otro."']
};
function spawnChicken(x, y) {
  const c = {
    k: 'chicken',
    x,
    y,
    dx: 1,
    dy: 0,
    sp: 30,
    life: 0,
    flee: 0,
    ph: 0,
    mission: true,
    L: 6,
    W: 6,
    state: 'go',
    t: 0
  };
  animals.push(c);
  S.mission.d.chicken = c;
}
function nextClue(i) {
  const M = S.mission,
    d = M.d;
  if (i >= 3) {
    const sp = rsp(300, 1800);
    spawnChicken(sp.x, sp.y);
    toast(_t('Fifí is somewhere near the marker. Slow down next to her!'), 'good');
    M.stage = 3;
    return;
  }
  mkPt('clue', rsp(200, 1600), d.names[i], {i});
}
/* what happens when the player uses a mission point (E); state lives in S.mission.d so it can be saved */
const MPT = {
  gas: o => gasSeller(o),
  pigyard: o => {
    const M = S.mission,
      d = M.d;
    if (me.pax.length >= capacity()) {
      toast(_t('No free seat for a pig!'), 'warn');
      return;
    }
    let best = null;
    paradas.forEach(p => {
      const dd = Math.hypot(p.x - me.x, p.y - me.y);
      if (dd > 900 && (!best || Math.random() < 0.3)) best = p;
    });
    best = best || paradas[0];
    me.pax.push({pig: true, dest: best, fare: 0, est: 90, t: 0, col: '#ffb6c1', bail: 0});
    d.anx = 0;
    M.stage = 1;
    rmPt(o);
    toast(_t('The pig is aboard! Smooth driving…'), 'good');
  },
  pkg: o => {
    const M = S.mission;
    M.stage = 1;
    rmPt(o);
    toast(_t('Got it! Deliver before the lights return!'), 'good');
    mkPt('deliver', rsp(800, 2400), 'Deliver the package');
  },
  deliver: o => {
    rmPt(o);
    completeMission(Math.floor(S.mission.d.tl * 0.8));
  },
  clue: o => {
    const d = S.mission.d,
      i = o.i;
    showTalk(d.names[i], _t('{0}<br><i>(Neighbour clue {1}/3)</i>', d.lines[i], i + 1), [
      {
        label: 'Gracias',
        fn: () => {
          rmPt(o);
          nextClue(i + 1);
        }
      }
    ]);
  },
  seller: o => {
    const d = S.mission.d,
      it = o.item;
    if (d.items[it]) {
      toast(_t('You already have that.'));
      return;
    }
    if (o.mishap && !o.tried) {
      o.tried = true;
      toast(PARTY[it][1], 'warn');
      return;
    }
    d.items[it] = true;
    if (it === 'ice') d.iceT = 80;
    S.mpts.filter(m => m.item === it).forEach(rmPt);
    toast(_t('Got the {0}! {1}/4', it, Object.keys(d.items).length), 'good');
    sfxBoard();
  },
  house: o => {
    const d = S.mission.d,
      miss = ['rum', 'ice', 'music', 'food'].filter(x => !d.items[x]);
    if (miss.length) {
      toast(_t('Still missing: {0}', miss.join(', ')), 'warn');
      return;
    }
    rmPt(o);
    completeMission();
  },
  part: o => {
    const d = S.mission.d;
    d.parts++;
    rmPt(o);
    toast(_t('Got: {0} ({1}/3)', o.label, d.parts), 'good');
    sfxBoard();
    if (d.parts >= 3) mkPt('orestes', giverNPC('repair'), 'Orestes: fix the fridge');
  },
  orestes: o => {
    rmPt(o);
    completeMission();
  },
  chickret: o => {
    rmPt(o);
    completeMission();
  },
  florist: o => {
    const M = S.mission,
      m = M.d.m;
    if (S.money < 12) {
      toast(_t('You need $12.'), 'warn');
      return;
    }
    S.money -= 12;
    rmPt(o);
    M.stage = 1;
    sfxCash();
    toast(_t('Roses bought! Find {0} (pink heart).', m.name), 'good');
    romGive(m, _t('Give roses to {0}', m.name));
  },
  cassette: o => {
    const M = S.mission,
      m = M.d.m;
    if (o.k === 0 && !o.tried && Math.random() < 0.6) {
      o.tried = true;
      toast(_t('"El casete se enredó, hermano."'), 'warn');
      return;
    }
    S.mpts.filter(x => x.kind === 'cassette').forEach(rmPt);
    M.stage = 1;
    toast(_t('Bolero cassette found! Find {0}', m.name), 'good');
    sfxBoard();
    romGive(m, _t('Give the cassette to {0}', m.name));
  },
  jeweller: o => {
    const M = S.mission,
      m = M.d.m;
    if (S.money < 40) {
      toast(_t('You need $40.'), 'warn');
      return;
    }
    S.money -= 40;
    rmPt(o);
    M.stage = 1;
    sfxCash();
    toast(_t('Gift bought! Find {0}', m.name), 'good');
    romGive(m, _t('Give the gift to {0}', m.name));
  },
  romgive: o => {
    const m = o.follow;
    if (!mamaPos(m)) {
      toast(_t('{0} left. Find her again!', m.name), 'warn');
      return;
    }
    rmPt(o);
    finishRom(m);
  }
};
function romGive(m, label) {
  const p = mamaPos(m) || VEN.cafe;
  mkPt('romgive', p, label, {follow: m, r: 46});
}
function startMission(id) {
  S.mission = {id, stage: 0, t: 0, d: {}};
  S.mpts = [];
  const M = S.mission,
    d = M.d;
  switch (id) {
    case 'gas':
      d.cans = 0;
      for (let i = 0; i < 4; i++) mkPt('gas', rsp(150), 'Gas seller', {price: ri(25, 95), hag: false});
      break;
    case 'pig':
      mkPt('pigyard', rsp(200, 1500), "Don Ernesto's backyard: load the pig");
      break;
    case 'blackout':
      S.blackout = true;
      d.tl = 140;
      mkPt('pkg', rsp(250, 1400), 'Medicine package');
      break;
    case 'chicken':
      d.names = CHICKEN.names;
      d.lines = CHICKEN.lines;
      nextClue(0);
      break;
    case 'wifi':
      d.spots = [];
      for (let i = 0; i < 4; i++) d.spots.push(rsp(200));
      d.live = Math.floor(Math.random() * 4);
      d.next = rand(18, 26);
      d.dl = 0;
      d.tl = 260;
      break;
    case 'party':
      d.items = {};
      d.iceT = 0;
      d.sellers = [];
      for (const it in PARTY) {
        const bad = Math.random() < 0.6;
        [0, 1].forEach(k =>
          mkPt('seller', rsp(150), PARTY[it][0] + (k ? ' (B)' : ''), {item: it, mishap: k === 0 && bad})
        );
      }
      mkPt('house', rsp(400), 'Birthday house');
      break;
    case 'repair':
      d.parts = 0;
      ['Washing-machine drum', 'Soviet motor', 'Rubber belt'].forEach(n => mkPt('part', rsp(200), n));
      break;
  }
  sfxBoard();
  toast(_t('MISSION: {0}', MD[id].title), 'good');
}
function gasSeller(p) {
  const d = S.mission.d;
  showTalk(
    _t('Gas seller'),
    _t(
      '"Una lata de gasolina… <b>${0}</b>. Precio justo, compadre."<br><i>(Everyone has a different price.)</i><br>You have ${1}.',
      p.price,
      Math.floor(S.money)
    ),
    [
      {
        label: _t('Buy ${0}', p.price),
        dis: S.money < p.price,
        fn: () => {
          S.money -= p.price;
          d.cans++;
          rmPt(p);
          sfxCash();
          toast(_t('Can bought ({0}/3)', d.cans), 'good');
          if (d.cans >= 3) completeMission();
        }
      },
      {
        label: p.hag ? '(already haggled)' : 'Haggle',
        dis: p.hag,
        fn: () => {
          p.hag = true;
          if (Math.random() < 0.5) {
            p.price = Math.max(10, Math.round(p.price * 0.6));
            toast(_t('Discount! New price ${0}', p.price), 'good');
          } else {
            p.price = Math.round(p.price * 1.3);
            toast(_t('He took offence. New price ${0}', p.price), 'warn');
          }
          gasSeller(p);
          return 'keep';
        }
      },
      {label: 'Leave', pink: 1}
    ]
  );
  return 'keep';
}
function completeMission(bonus) {
  const M = S.mission;
  if (!M) return;
  const def = MD[M.id];
  let rew = def.rew + (bonus || 0);
  S.money += rew;
  S.missionPay += rew;
  S.done[M.id] = 1;
  if (M.id === 'gas') {
    me.fuel = 100;
    me.tape++;
  }
  if (M.id === 'repair') me.tape += 3;
  S.mission = null;
  S.mpts = [];
  S.blackout = false;
  sfxCash();
  const n = Object.keys(S.done).length;
  setTimeout(
    () =>
      showTalk(
        _t('¡Misión cumplida!'),
        '<b>' +
          def.title +
          '</b><br>Reward: <b style="color:var(--yel)">$' +
          rew +
          '</b>' +
          (M.id === 'gas' ? ' + full tank + tape' : '') +
          (M.id === 'repair' ? ' + 3 duct tape' : '') +
          '<br>Missions completed: ' +
          n +
          '/7',
        [{label: 'Dale'}]
      ),
    80
  );
}
function failMission(msg) {
  if (!S.mission) return;
  toast(_t('MISSION FAILED: {0}', msg), 'warn');
  S.mission = null;
  S.mpts = [];
  S.blackout = false;
  me.pax = me.pax.filter(p => !p.pig);
}
function pigDelivered() {
  completeMission(Math.max(0, Math.floor(60 - (S.mission ? S.mission.d.anx : 0))));
}
function missionCrash(imp) {
  missionCrashDate(imp);
  const M = S.mission;
  if (!M) return;
  if (M.id === 'pig' && M.stage === 1) M.d.anx += imp * 0.55;
  if (M.id === 'party' && M.d.items.rum && imp > 45) {
    M.d.items.rum = false;
    toast(_t('¡Se rompió el ron! Buy another bottle.'), 'warn');
  }
}
function updateMissions(dt) {
  if (S.buff > 0) {
    S.buff -= dt;
    if (S.buff <= 0) toast(_t('The cafecito wore off.'));
  }
  const M = S.mission;
  if (!M) return;
  const d = M.d;
  M.t += dt;
  const sp = Math.hypot(me.vx, me.vy);
  if (M.id === 'pig' && M.stage === 1) {
    const slip = Math.abs(-me.vx * Math.sin(me.a) + me.vy * Math.cos(me.a));
    d.anx = Math.max(0, d.anx - 4 * dt + (slip > 100 ? (slip - 100) * 0.05 * dt : 0));
    if (!me.pax.some(p => p.pig)) {
      failMission('You lost the pig.');
      return;
    }
    if (d.anx >= 100) {
      me.pax = me.pax.filter(p => !p.pig);
      animals.push({
        k: 'pig',
        x: me.x,
        y: me.y,
        dx: 1,
        dy: 0,
        sp: 55,
        life: 0,
        flee: 0,
        ph: 0,
        L: 7,
        W: 5,
        state: 'run',
        t: 0
      });
      failMission('The pig escaped!');
    }
  }
  if (M.id === 'blackout') {
    d.tl -= dt;
    if (d.tl <= 0) failMission('The power came back on.');
  }
  if (M.id === 'wifi') {
    d.tl -= dt;
    d.next -= dt;
    if (d.tl <= 0) {
      failMission('Out of time.');
      return;
    }
    if (d.next <= 0) {
      d.next = rand(16, 26);
      let n;
      do {
        n = Math.floor(Math.random() * 4);
      } while (n === d.live);
      d.live = n;
      toast(_t('¡Se cayó la conexión! The signal moved.'), 'warn');
    }
    const w = d.spots[d.live],
      dist = Math.hypot(me.x - w.x, me.y - w.y);
    d.dist = dist;
    d.bars = clamp(5 - Math.floor(dist / 110), 0, 5);
    if (dist < 46 && sp < 30) {
      d.dl = Math.min(2000, d.dl + 62 * dt);
      if (d.dl >= 2000) completeMission(Math.floor(d.tl * 0.3));
    }
  }
  if (M.id === 'party' && d.items.ice) {
    d.iceT -= dt;
    if (d.iceT <= 0) {
      d.items.ice = false;
      toast(_t('¡El hielo se derritió! Get more ice.'), 'warn');
    }
  }
  if (M.id === 'chicken' && d.chicken && !d.caught) {
    const c = d.chicken;
    if (Math.hypot(ACT().x - c.x, ACT().y - c.y) < 24 && (S.foot || sp < 70)) {
      d.caught = true;
      animals.splice(animals.indexOf(c), 1);
      M.stage = 4;
      toast(_t('¡Te agarré, Fifí! Take her back to Doña Marta.'), 'good');
      sfxBoard();
      mkPt('chickret', giverNPC('chicken'), 'Return Fifí to Doña Marta');
    }
  }
}
function missionLines() {
  const M = S.mission;
  if (!M) return S.date ? dateLines() : null;
  const d = M.d,
    def = MD[M.id];
  let l = [];
  switch (M.id) {
    case 'gas':
      l.push(_t('Cans: {0}/3 · sellers = orange markers', d.cans));
      break;
    case 'pig':
      l.push(M.stage ? 'Deliver the pig (see seat chip).' : 'Go to the backyard marker.');
      if (M.stage) l.push(_t('Pig stress: <b>{0}%</b> {1}', Math.floor(d.anx), bar(d.anx, '#ff7aa2')));
      break;
    case 'blackout':
      l.push((M.stage ? _t('Deliver it!') : _t('Pick up the package.')) + ' ');
      l.push(_t('Time left: <b>{0}s</b>', Math.ceil(d.tl)));
      break;
    case 'chicken':
      l.push(
        M.stage < 3
          ? 'Ask the neighbours (orange marker).'
          : M.stage === 3
            ? 'Catch Fifí: go near, slow down!'
            : 'Return Fifí to Doña Marta.'
      );
      break;
    case 'wifi':
      l.push(_t('Signal: {0}', '▮'.repeat(d.bars || 0) + '▯'.repeat(5 - (d.bars || 0))));
      l.push(_t('Download: <b>{0} / 2000 MB</b> {1}', Math.floor(d.dl), bar(d.dl / 20, '#33e0ff')));
      l.push(_t('Park inside the hotspot ring · time {0}s', Math.ceil(d.tl)));
      break;
    case 'party':
      ['rum', 'ice', 'music', 'food'].forEach(k =>
        l.push(
          (d.items[k] ? '✔ ' : '☐ ') +
            _t(k) +
            (k === 'ice' && d.items.ice ? _t(' (melts {0}s)', Math.ceil(d.iceT)) : '')
        )
      );
      l.push('Then go to the birthday house.');
      break;
    case 'rom':
      l.push(
        M.stage
          ? _t('Find {0} (pink ♥ marker follows her routine)', d.m.name)
          : d.kind === 'flowers'
            ? 'Buy roses at the florist.'
            : d.kind === 'serenade'
              ? 'Find a bolero cassette.'
              : 'Buy a gift at the jeweller.'
      );
      l.push(_t('Time left: <b>{0}s</b>', Math.ceil(d.tl)));
      break;
    case 'repair':
      l.push(_t('Parts: {0}/3{1}', d.parts, d.parts >= 3 ? _t(' → back to Orestes') : ''));
      break;
  }
  return {title: def.title, lines: l};
}
const bar = (p, c) =>
  '<span style="display:inline-block;width:70px;height:7px;background:#1a0f1c;border:1px solid #000;vertical-align:middle"><i style="display:block;height:100%;width:' +
  clamp(p, 0, 100) +
  '%;background:' +
  c +
  '"></i></span>';
