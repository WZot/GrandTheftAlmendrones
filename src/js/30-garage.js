/* ==================== garage ==================== */
// New-game setup, Chicho's garage shop and the win screen.
// Uses S, me, cars, peds, fx, cps, paradas, ENG, PAINTS, FLEETP and the shop DOM elements.
// setup() is called from 34-input.js, 35-character.js, 36-main.js and loadGame (28-save.js); buy, openGarage and
// closeGarage are called from the input handlers; S.fleetN is used by the HUD and input files.
/**
 * Resets the whole world for a new game: state values, the player car, and the starting traffic, buses, rivals, police and waiting passengers.
 * Also used by loadGame before a save is applied on top.
 * Changes: cars, peds, fx, cps, paradas queues, S, me, S.cam, FLN, RIVN.
 */
function setup() {
  S.fly = false; // the flying DeLorean easter egg (34b-delorean.js) does not survive a new game or a load
  removeAurelio();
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
    gasStock: Object.fromEntries(GAS_Z.map((z, i) => ['s' + i, ri(45, 100)])),
    gasDrain: 20,
    delivered: 0,
    earned: 0,
    lost: 0,
    fleetEarn: 0,
    won: false,
    ended: false,
    cpTimer: 30,
    newsTimer: 22,
    spawnT: 0.5,
    ticker: null,
    intr: 0,
    strikes: 0,
    copWarnCd: 0,
    copWatch: '',
    hotT: 0,
    favor: 0,
    limoGiven: 0,
    horn: 'std',
    horns: {std: 1},
    exh: 'std',
    exhs: {std: 1},
    cigar: 0,
    paperD: 0,
    dayLast: 1,
    dl: [],
    plog: [],
    chopKnown: false,
    duck: 0,
    stash: [],
    rock: null,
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
  // Starting counts: 26 civilian cars, 4 buses, 5 rivals, 5 police (placeOnRoad keeps them at least 300 px from the player), 12 passengers.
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
  rivRoster.length = 0;
  rivPend.length = 0;
  S.cam.x = me.x;
  S.cam.y = me.y;
}
/**
 * Fuel price per percent of tank: 2.5 during a fuel shortage, otherwise 1.
 * @returns {number} Pesos per percent.
 * Uses: S.shortage.
 */
const fuelPrice = () => (S.shortage > 0 ? 2.5 : 1);
/** Price per fuel unit at a street pump: 1.5 normally, and it rises with a fuel shortage like the garage price does. */
const pumpPrice = () => 1.5 * fuelPrice();
// True when less than half a fuel unit is missing: the pump neither offers nor charges for a refill (the price shown and the
// price paid used to disagree for a tank between 98 and 100).
const tankFull = () => 100 - me.fuel < 0.5;
// How many cars the garage can keep for the player.
const STASH_MAX = 6;
// Cars kept at Chicho's garage (not the ones kept at the player's homes, which carry a home field).
const garageStash = () => S.stash.filter(v => !v.home);
// Litres per second that flow while E is held at a pump (the tank is 0..100, so a full refill from empty takes 4 s).
const PUMP_RATE = 25;
// Rationing: one customer can take at most this much fuel per visit to a station.
const RATION = 60;
/**
 * Index of the gas station the car is at, or -1.
 * @returns {number} Index into GAS_Z.
 */
const stationAt = () => GAS_Z.findIndex(z => Math.hypot(me.x - z.x, me.y - z.y) < z.r);
/**
 * Fuel left in a gas station (0 to 100).
 * @param {number} i Index into GAS_Z. @returns {number}
 */
const stockOf = i => (S.gasStock && S.gasStock['s' + i]) || 0;
/**
 * Refuels while E is held at a pump and the car is nearly stopped: fuel flows at PUMP_RATE per second and is paid for as it
 * flows (whole pesos, rounded up, at pumpPrice() per unit). It stops when E is released, the tank is full, the money runs out
 * or the car moves off; releasing early leaves a part-filled tank. A summary is shown when the session ends.
 * @param {number} dt Seconds. Uses/changes: S.pump (session {add, paid}), S.money, me.fuel, S.zone, K.e.
 */
function pumpStep(dt) {
  const at = S.mode === 'play' && S.zone && S.zone.k === 'gas' && Math.hypot(me.vx, me.vy) < 40;
  const gi = stationAt();
  // The ration counts per station and is forgotten after 45 s away from it.
  if (gi >= 0) {
    if (!S.ration || S.ration.gi !== gi) S.ration = {gi, used: 0, away: 0};
    S.ration.away = 0;
  } else if (S.ration && (S.ration.away += dt) > 45) S.ration = null;
  const rationed = gi >= 0 && S.ration.used >= RATION - 0.01;
  const want = at && K.e && !tankFull() && S.money >= 1 && gi >= 0 && stockOf(gi) > 0.05 && !rationed;
  if (want) {
    const s = S.pump || (S.pump = {add: 0, paid: 0, t: 0});
    const price = pumpPrice();
    let a = Math.min(PUMP_RATE * dt, 100 - me.fuel, stockOf(gi), RATION - S.ration.used);
    // never spend more than the player has: limit the fuel to what the money still buys
    const afford = (S.money + s.paid) / price - s.add;
    a = Math.max(0, Math.min(a, afford));
    me.fuel = Math.min(100, me.fuel + a);
    S.gasStock['s' + gi] = Math.max(0, stockOf(gi) - a);
    S.ration.used += a;
    s.add += a;
    s.t += dt;
    const need = Math.ceil(s.add * price - 1e-9);
    if (need > s.paid) {
      S.money -= need - s.paid;
      s.paid = need;
    }
    if (s.t > 0.12) {
      s.t = 0;
      sfxPumpTick();
    }
    return;
  }
  const s = S.pump;
  if (!s) return;
  S.pump = null;
  if (s.add < 0.05) return;
  sfxCash();
  toast(
    tankFull() ? _t('Tank full. -${0}', s.paid) : _t('Refuelled to {0}%. -${1}', Math.round(me.fuel), s.paid),
    'good'
  );
  if (gi >= 0 && stockOf(gi) <= 0.05)
    toast(_t('The pump runs dry: nothing left in this station. Try another, or find the fuel sellers.'), 'warn');
  else if (rationed && !tankFull()) toast(_t('Ración: at most {0} per customer. Come back later.', RATION), 'warn');
}
/**
 * Builds the list of shop rows (sections and items) from the current money, car and upgrades.
 * Each item row has id, name, description, price, button label and a disabled flag.
 * @returns {Object[]} Rows for renderShop; a row with sec is a section header.
 * Uses: S, me, ENG, PAINTS, FLEETP, fuelPrice.
 */
function shopRows() {
  const rows = [];
  const row = (id, n, d, price, label, dis) => rows.push({id, n, d, price, label, dis});
  // The car park: a stolen car can be stored here (also a way to make it cool down), and stored cars can be fetched again.
  rows.push({sec: _t('Car park ({0}/{1} cars stored)', garageStash().length, STASH_MAX)});
  if (me.stolen)
    row(
      'st_store',
      _t('Store this {0}', modelName(me.stolen.t)),
      _t('Park it in the garage for good: no heat, no fuss. You can fetch it any time.'),
      0,
      _t('Store'),
      garageStash().length >= STASH_MAX
    );
  else rows.push({n: _t('Drive a stolen car in to store it here.'), d: '', label: '–', dis: true, id: 'x'});
  S.stash.forEach(
    (v, i) =>
      !v.home &&
      row(
        'st_get' + i,
        modelName(v.t) + ' <span class="sw" style="background:' + v.col + '"></span>',
        _t('Fuel {0}%, condition {1}%. It waits outside the garage.', Math.round(v.fuel), Math.round(100 - v.brk * 14)),
        0,
        _t('Fetch'),
        false
      )
  );
  // A stolen car can be repaired, refuelled, painted and re-registered here too; engines and parts only fit your own almendrón.
  if (me.stolen && !me.stolen.owned) {
    rows.push({sec: _t('Papers')});
    row(
      'reg',
      _t('Re-register under the table'),
      _t('Forged papers and new plates. Nobody is looking for this car any more.'),
      regPrice(),
      S.hotT > 0 ? '$' + regPrice() : _t('Clean'),
      S.hotT <= 0 || S.money < regPrice()
    );
  }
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
  if (!me.stolen) rows.push({sec: 'Engine swap'});
  Object.keys(ENG).forEach(k => {
    if (me.stolen) return;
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
  if (me.stolen)
    rows.push({n: _t('Engines and parts only fit your own almendrón.'), d: '', label: '–', dis: true, id: 'x'});
  else rows.push({sec: 'Parts'});
  if (!me.stolen) {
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
  }
  garageSoundRows(row, rows);
  rows.push({sec: 'Paint (clears your wanted level)'});
  const curCol = me.stolen ? me.stolen.col : me.color;
  PAINTS.forEach((p, i) => {
    if (me.stolen && !i) return; // "original rust" is your own car's colour
    row(
      'paint' + i,
      '<span class="sw" style="background:' + p.c + '"></span>' + p.n,
      i ? 'Fresh coat. Cops forget your car.' : 'Back to honest rust.',
      p.p,
      curCol === p.c ? 'CURRENT' : p.p ? '$' + p.p : 'Free',
      curCol === p.c || S.money < p.p
    );
  });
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
// Price of re-registering a hot stolen car at the garage (the chop shop does it for less, but also repaints it at random).
const REG_PRICE = 100;
// A government limousine needs far better forged papers: $600.
const regPrice = () => (me.stolen && me.stolen.t === 'limo' ? 600 : REG_PRICE);
/**
 * Counts the hired fleet cars on the road (not including the player car).
 * @returns {number}
 */
S.fleetN = () => cars.filter(c => c.kind === 'fleet').length;
/**
 * Redraws the shop HTML from shopRows() and sets Chicho's random remark and the money line.
 * Uses: DOM elements shop and chicho, S.money.
 */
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
/**
 * Handles one shop purchase by row id: repair, fuel, tape, permit, engine, parts, paint or fleet car. Does nothing if the player cannot afford it.
 * Paint also clears the wanted level and sends cops back to patrol. The fifth car sets the win flag.
 * @param {string} id Row id from shopRows (for example "eng_v8", "paint2", "fleet").
 * Changes: S.money, S.permit, S.heat, S.won, S.winPending, me, cars. Redraws the shop.
 */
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
    S.strikes = 0; // new papers: the police forget the earlier notices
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
  } else if (garageSoundBuy(id)) {
    // horn or exhaust: handled in 21b-horns.js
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
      if (me.stolen) me.stolen.col = p.c;
      else me.color = p.c;
      S.heat = 0;
      cars.forEach(c => {
        if (c.kind === 'cop') c.state = 'patrol';
      });
      refreshSprite();
    }
  } else if (id === 'reg' && me.stolen && S.hotT > 0 && m >= regPrice()) {
    S.money -= regPrice();
    S.hotT = 0;
    toast(_t('Papers done, no questions asked. Nobody is looking for this car now.'), 'good');
  } else if (id === 'st_store') {
    storeCar();
    return;
  } else if (id.startsWith('st_get')) {
    fetchCar(+id.slice(6));
    return;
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
        ensureAurelio();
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
/**
 * Opens the garage screen and freezes the car. Refused while driving a stolen car.
 * Uses/changes: S.mode (set to "garage"), me.stolen.
 */
function openGarage() {
  if (S.mode !== 'play') return;
  S.mode = 'garage';
  me.vx = me.vy = 0;
  renderShop();
  $('garage').classList.remove('hidden');
}
/**
 * Stores the stolen car the player is driving in the garage car park and puts the player on foot at the garage door, with the
 * own car marked on the map (like selling at the chop shop, but the car is kept). Cools the car down for good.
 * Uses/changes: S.stash, me, cars, S (myCar, hotT, wps, foot, cam, mode).
 */
function storeCar(home) {
  if (!me.stolen || (home ? homeStash(home).length >= HOME_SLOTS[home.id] : garageStash().length >= STASH_MAX)) return;
  const v = me.stolen;
  S.stash.push({
    t: v.t,
    col: v.col,
    seed: v.seed,
    rust: v.rust || 0,
    fuel: me.fuel,
    brk: me.brk,
    owned: v.owned,
    home: home ? home.id : undefined
  });
  const o = S.myCar;
  me.stolen = null;
  S.hotT = 0;
  if (o) {
    const k = cars.indexOf(o.ent);
    if (k >= 0) cars.splice(k, 1);
    me.x = o.x;
    me.y = o.y;
    me.a = o.a;
    me.fuel = o.fuel;
    me.brk = o.brk;
    S.myCar = null;
    S.wps = S.wps.filter(w => w.label !== 'Your almendrón');
  }
  me.vx = me.vy = 0;
  refreshSprite();
  S.wps.push({x: me.x, y: me.y, label: 'Your almendrón'});
  S.foot = home
    ? {x: home.x, y: home.y, ph: 0, mv: 0, stun: 0, face: 1}
    : {x: GARAGE_Z.x + 30, y: GARAGE_Z.y + 30, ph: 0, mv: 0, stun: 0, face: 1};
  S.cam.x = S.foot.x;
  S.cam.y = S.foot.y;
  sfxBoard();
  toast(
    home
      ? _t('Stored at {0}. Your almendrón is marked on the map; walk back to it.', home.n)
      : _t('Stored. Your almendrón is marked on the map; walk back to it.'),
    'good'
  );
  closeGarage();
}
/**
 * Takes stored car i out of the car park: it stands unlocked, owned (no heat) beside the garage, ready for G.
 * @param {number} i Index into S.stash. Uses/changes: S.stash, cars.
 */
function fetchCar(i) {
  const v = S.stash[i];
  if (!v) return;
  const spr = carSprite({t: v.t, col: v.col, seed: v.seed, rust: v.rust || 0});
  const h = v.home && PROPS.find(p => p.id === v.home),
    yard = h && propYard(h),
    e = parkedEntry(yard ? yard.x : GARAGE_Z.x - 46, yard ? yard.y : GARAGE_Z.y + 34, yard ? yard.a : 0, spr, {
      t: v.t,
      col: v.col,
      seed: v.seed,
      rust: v.rust || 0,
      fuel: v.fuel,
      brk: v.brk,
      locked: false,
      alarm: false,
      mine: true,
      owned: v.owned
    });
  S.stash.splice(i, 1);
  cars.push(e);
  sfxBoard();
  toast(
    h
      ? _t('Your {0} is waiting in the yard. Walk up and press G.', modelName(v.t))
      : _t('Your {0} is waiting outside the garage. Walk up and press G.', modelName(v.t)),
    'good'
  );
  closeGarage();
}
/**
 * Closes the garage and returns to play mode; shows the win screen if the win was reached while shopping.
 * Uses/changes: S.mode, S.winPending, S.won.
 */
function closeGarage() {
  $('garage').classList.add('hidden');
  if (S.mode === 'garage') S.mode = 'play';
  if (S.winPending && S.won) {
    S.winPending = false;
    setTimeout(showWin, 200);
  }
}
/**
 * Shows the win screen with fares delivered, money earned (own plus fleet) and fares lost.
 * Changes: S.mode (set to "won").
 */
function showWin() {
  S.mode = 'won';
  $('winH').textContent = '¡VIVA EL ALMENDRÓN!';
  $('winTxt').innerHTML = _t(
    'Five almendrones roll through Havana. <br><br>Fares delivered: <b>{0}</b> · Earned: <b>${1}</b><br>Fares lost to stalls: ${2}',
    S.delivered,
    Math.floor(S.earned + S.fleetEarn),
    Math.floor(S.lost)
  );
  if (!S.done.last)
    $('winTxt').innerHTML +=
      '<br><br><i>' + _t('Don Aurelio is waiting by the garage. He has one last ride for you.') + '</i>';
  $('win').classList.remove('hidden');
}
