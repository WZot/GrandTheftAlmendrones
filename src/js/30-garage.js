/* ==================== garage ==================== */
function setup() {
  cars.length = 0;
  peds.length = 0;
  fx.length = 0;
  cps.length = 0;
  paradas.forEach(p => (p.q.length = 0));
  S.wps = [];
  Object.assign(S, {
    clock: 0,
    money: 100,
    heat: 0,
    permit: 150,
    bribeCd: 0,
    shortage: 0,
    delivered: 0,
    earned: 0,
    lost: 0,
    fleetEarn: 0,
    won: false,
    cpTimer: 30,
    newsTimer: 22,
    spawnT: 0.5,
    ticker: null,
    intr: 0,
    strikes: 0,
    copWarnCd: 0,
    copWatch: '',
    hotT: 0,
    chopKnown: false,
    myCar: null
  });
  Object.assign(me, {
    x: GARAGE_Z.x,
    y: GARAGE_Z.y,
    a: Math.PI / 2,
    vx: 0,
    vy: 0,
    pax: [],
    brk: 0,
    fuel: 100,
    engine: 'v8',
    own: {v8: 1},
    up: {wheel: 0, shocks: 0, bench: 0},
    color: '#b9573c',
    stall: null,
    cough: 0,
    tape: 1,
    prevT: 7,
    stolen: null
  });
  refreshSprite();
  for (let i = 0; i < 26; i++) {
    const c = newCar('civ');
    if (placeOnRoad(c, 0)) cars.push(c);
  }
  for (let i = 0; i < 4; i++) {
    const c = newCar('bus');
    if (placeOnRoad(c, 0)) cars.push(c);
  }
  for (let i = 0; i < 5; i++) {
    const c = newCar('rival');
    if (placeOnRoad(c, 0)) cars.push(c);
  }
  for (let i = 0; i < 5; i++) {
    const c = newCar('cop');
    if (placeOnRoad(c, 300)) cars.push(c);
  }
  for (let i = 0; i < 12; i++) spawnPax();
  resetWorldLife();
  FLN = 0;
  RIVN = 0;
  S.cam.x = me.x;
  S.cam.y = me.y;
}
const fuelPrice = () => (S.shortage > 0 ? 2.5 : 1);
function shopRows() {
  const rows = [];
  const m = Math.floor(S.money);
  const row = (id, n, d, price, label, dis) => rows.push({id, n, d, price, label, dis});
  rows.push({sec: 'Basics'});
  row('repair', 'Patch the chassis', 'Restores the engine to 100%.', 40, '$40', me.brk < 3 || S.money < 40);
  const fcost = Math.ceil((100 - me.fuel) * fuelPrice());
  row(
    'fuel',
    'Fill the tank',
    _t('Black-market diesel in a jerry can{0}.', S.shortage > 0 ? _t(' — SHORTAGE PRICES') : ''),
    fcost,
    '$' + fcost,
    me.fuel > 98 || S.money < fcost
  );
  row(
    'tape',
    'Duct tape roll (T)',
    _t('Restores 24% engine health anywhere. You have {0}.', me.tape),
    35,
    '$35',
    me.tape >= 6 || S.money < 35
  );
  row(
    'permit',
    'Taxi permit (4 min)',
    _t('Without one, every Lada is a threat. Current: {0}s.', Math.ceil(S.permit)),
    120,
    '$120',
    S.money < 120 || S.permit > 400
  );
  rows.push({sec: 'Engine swap'});
  Object.keys(ENG).forEach(k => {
    const e = ENG[k];
    const owned = me.own[k];
    row(
      'eng_' + k,
      e.n,
      e.d,
      e.price || 0,
      owned ? (me.engine === k ? 'EQUIPPED' : 'Equip') : '$' + e.price,
      me.engine === k || (!owned && S.money < e.price)
    );
  });
  rows.push({sec: 'Parts'});
  row(
    'wheel',
    'Lada steering wheel',
    'Sharper turning and grip.',
    140,
    me.up.wheel ? 'OWNED' : '$140',
    me.up.wheel || S.money < 140
  );
  row(
    'shocks',
    'Tractor shock absorbers',
    'Bumps and crashes damage the engine 35% less.',
    200,
    me.up.shocks ? 'OWNED' : '$200',
    me.up.shocks || S.money < 200
  );
  row(
    'bench',
    'Extra bench seat (+2 seats)',
    'Cram in 8 passengers. Handling: regrettable.',
    220,
    me.up.bench ? 'OWNED' : '$220',
    me.up.bench || S.money < 220
  );
  rows.push({sec: 'Paint (clears your wanted level)'});
  PAINTS.forEach((p, i) =>
    row(
      'paint' + i,
      '<span class="sw" style="background:' + p.c + '"></span>' + p.n,
      i ? 'Fresh coat. Cops forget your car.' : 'Back to honest rust.',
      p.p,
      me.color === p.c ? 'CURRENT' : p.p ? '$' + p.p : 'Free',
      me.color === p.c || S.money < p.p
    )
  );
  rows.push({sec: _t('Fleet ({0}/5 almendrones)', 1 + S.fleetN())});
  const fn = S.fleetN();
  if (fn < 4)
    row(
      'fleet',
      'Buy another almendrón',
      'A hired driver cruises Havana and earns you pesos.',
      FLEETP[fn],
      '$' + FLEETP[fn],
      S.money < FLEETP[fn]
    );
  else rows.push({n: 'Fleet complete!', d: 'Five cars on the road.', label: '✔', dis: true, id: 'x'});
  return rows;
}
S.fleetN = () => cars.filter(c => c.kind === 'fleet').length;
function renderShop() {
  const sh = $('shop');
  let h = '';
  shopRows().forEach(r => {
    if (r.sec) {
      h += '<div class="sec">' + r.sec + '</div>';
      return;
    }
    h +=
      '<div><div class="n">' +
      r.n +
      '</div><div class="d">' +
      r.d +
      '</div></div><button class="btn" data-id="' +
      r.id +
      '" ' +
      (r.dis ? 'disabled' : '') +
      '>' +
      r.label +
      '</button>';
  });
  sh.innerHTML = h;
  $('chicho').innerHTML =
    '' +
    _t(
      'Chicho: "{0}" — You have <b style="color:var(--yel)">${1}</b>',
      pick([
        'Coño, qué desastre es este motor.',
        'Tengo cinta, tengo diésel, tengo fe.',
        'Esto lo arreglo con una cuchara.',
        'Mi hermano, con eso no llegas a Marianao.'
      ]),
      Math.floor(S.money)
    );
}
function buy(id) {
  const m = S.money;
  if (id === 'repair' && m >= 40) {
    S.money -= 40;
    me.brk = 0;
    me.stall = null;
  } else if (id === 'fuel') {
    const c = Math.ceil((100 - me.fuel) * fuelPrice());
    if (m >= c) {
      S.money -= c;
      me.fuel = 100;
    }
  } else if (id === 'tape' && m >= 35) {
    S.money -= 35;
    me.tape++;
  } else if (id === 'permit' && m >= 120) {
    S.money -= 120;
    S.permit += 240;
  } else if (id.startsWith('eng_')) {
    const k = id.slice(4),
      e = ENG[k];
    if (me.own[k] || m >= e.price) {
      if (!me.own[k]) {
        S.money -= e.price;
        me.own[k] = 1;
      }
      me.engine = k;
      refreshSprite();
    }
  } else if (id === 'wheel' && m >= 140) {
    S.money -= 140;
    me.up.wheel = 1;
  } else if (id === 'shocks' && m >= 200) {
    S.money -= 200;
    me.up.shocks = 1;
  } else if (id === 'bench' && m >= 220) {
    S.money -= 220;
    me.up.bench = 1;
  } else if (id.startsWith('paint')) {
    const p = PAINTS[+id.slice(5)];
    if (m >= p.p) {
      S.money -= p.p;
      me.color = p.c;
      S.heat = 0;
      cars.forEach(c => {
        if (c.kind === 'cop') c.state = 'patrol';
      });
      refreshSprite();
    }
  } else if (id === 'fleet') {
    const fn = S.fleetN();
    if (fn < 4 && m >= FLEETP[fn]) {
      S.money -= FLEETP[fn];
      const c = newCar('fleet');
      initFleet(c, FLEETP[fn]);
      if (placeOnRoad(c, 0)) {
        cars.push(c);
      }
      toast(_t('New almendrón joins your fleet! ({0}/5)', fn + 2), 'good');
      if (fn + 2 >= 5 && !S.won) {
        S.won = true;
        setTimeout(() => {
          if (S.mode === 'play') showWin();
        }, 300);
        S.winPending = true;
      }
    }
  }
  sfxCash();
  renderShop();
}
function openGarage() {
  if (S.mode !== 'play') return;
  if (me.stolen) {
    toast(_t('Chicho: "Not with that car, compadre. Try the desguace."'), 'warn');
    return;
  }
  S.mode = 'garage';
  me.vx = me.vy = 0;
  renderShop();
  $('garage').classList.remove('hidden');
}
function closeGarage() {
  $('garage').classList.add('hidden');
  if (S.mode === 'garage') S.mode = 'play';
  if (S.winPending && S.won) {
    S.winPending = false;
    setTimeout(showWin, 200);
  }
}
function showWin() {
  S.mode = 'won';
  $('winTxt').innerHTML = _t(
    'Five almendrones roll through Havana. <br><br>Fares delivered: <b>{0}</b> · Earned: <b>${1}</b><br>Fares lost to stalls: ${2}',
    S.delivered,
    Math.floor(S.earned + S.fleetEarn),
    Math.floor(S.lost)
  );
  $('win').classList.remove('hidden');
}
