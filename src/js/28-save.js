/* ==================== save / load (localStorage) ==================== */
const SAVEK = 'gta_almendrones_save_v1',
  AUTOK = 'gta_almendrones_auto_v1';
/* ---- save validation and migration ----
   Every save (browser storage or imported file) goes through prepareSave() before the game touches it:
   migrateSave() upgrades old versions, sanitizeSave() whitelists keys and clamps every value. */
const SAVE_VER = 1;
const SAVE_MIGRATIONS = {}; /* SAVE_MIGRATIONS[n]=d=>d upgrades a version n save to version n+1 */
function migrateSave(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  let v = d.v | 0;
  if (v < 1 || v > SAVE_VER) return null; /* unknown or newer version: refuse, do not guess */
  while (v < SAVE_VER) {
    const f = SAVE_MIGRATIONS[v];
    if (!f) return null;
    d = f(d) || d;
    v++;
    d.v = v;
  }
  return d;
}
const sNum = (v, lo, hi, def) => {
  v = Number(v);
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
};
const sInt = (v, lo, hi, def) => Math.round(sNum(v, lo, hi, def));
const sObj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : null);
const sKey = k => /^[A-Za-z0-9_-]{1,32}$/.test(k);
const sText = (v, n) =>
  String(v == null ? '' : v)
    .replace(/[<>&"'`\u0000-\u001f]/g, '')
    .slice(0, n);
const sLabel = (v, n) =>
  String(v == null ? '' : v)
    .replace(/[<>&"`\u0000-\u001f]/g, '')
    .slice(0, n); /* like sText but keeps apostrophes */
function sMap(o, lo, hi, allowed) {
  const r = {},
    src = sObj(o);
  if (!src) return r;
  for (const k of Object.keys(src)) {
    if (!sKey(k) || (allowed && !allowed.includes(k))) continue;
    const n = Number(src[k]);
    if (Number.isFinite(n)) r[k] = Math.min(hi, Math.max(lo, n));
  }
  return r;
}
function sanitizeSave(d) {
  const iS = sObj(d && d.S),
    iM = sObj(d && d.me);
  if (!iS || !iM) return null;
  const o = {v: SAVE_VER, t: sNum(d.t, 0, 8.64e15, Date.now()), S: {}, me: {}, mamas: {}, fleet: [], wps: []};
  const ic = sObj(d.ch);
  if (ic)
    o.ch = {name: sText(ic.name, 14), g: ic.g === 'f' ? 'f' : 'm', sk: sInt(ic.sk, 0, 5, 2), hc: sInt(ic.hc, 0, 5, 0)};
  /* game state: only keys present in the file are kept, the rest come from setup() */
  const big = 1e9,
    nums = {
      money: [0, big],
      permit: [0, 1e5],
      clock: [0, big],
      delivered: [0, big],
      earned: [0, big],
      lost: [0, big],
      fleetEarn: [0, big],
      shortage: [0, 1e6],
      rep: [0, 130],
      hotT: [0, 1e4],
      cleanDates: [0, 1e6],
      dates: [0, 1e6],
      rentAcc: [0, 1e6],
      jails: [0, 1e6]
    };
  for (const k in nums) if (k in iS) o.S[k] = sNum(iS[k], nums[k][0], nums[k][1], 0);
  if ('startHour' in iS) o.S.startHour = sInt(iS.startHour, 0, 23, 9);
  if ('station' in iS) o.S.station = sInt(iS.station, 0, 99, 1);
  if ('miniMode' in iS) o.S.miniMode = sInt(iS.miniMode, 0, 2, 0);
  if ('chopKnown' in iS) o.S.chopKnown = !!iS.chopKnown;
  if ('won' in iS) o.S.won = !!iS.won;
  if ('voice' in iS) o.S.voice = !!iS.voice;
  if ('done' in iS) o.S.done = sMap(iS.done, 0, 1);
  if ('aff' in iS) o.S.aff = sMap(iS.aff, 0, 100);
  if ('inv' in iS) o.S.inv = sMap(iS.inv, 0, 99);
  if ('sown' in iS) o.S.sown = sMap(iS.sown, 0, 1);
  if ('props' in iS) o.S.props = sMap(iS.props, 0, 1);
  if ('achv' in iS) o.S.achv = sMap(iS.achv, 0, 1);
  if ('style' in iS) {
    const st = sObj(iS.style) || {};
    o.S.style = {};
    for (const k in STYLE) o.S.style[k] = sInt(st[k], 0, STYLE[k][1].length - 1, 0);
  }
  /* player car */
  const m = o.me,
    gx = WPX - 1,
    gy = HPX - 1;
  if ('x' in iM) m.x = sNum(iM.x, 0, gx, GARAGE_Z.x);
  if ('y' in iM) m.y = sNum(iM.y, 0, gy, GARAGE_Z.y);
  if ('a' in iM) m.a = sNum(iM.a, -1e3, 1e3, 0);
  if ('brk' in iM) m.brk = sNum(iM.brk, 0, 100, 0);
  if ('fuel' in iM) m.fuel = sNum(iM.fuel, 0, 100, 100);
  m.engine = ENG[iM.engine] ? iM.engine : 'v8';
  m.own = sMap(iM.own, 0, 1, Object.keys(ENG));
  m.own[m.engine] = 1;
  const iu = sObj(iM.up) || {};
  m.up = {wheel: iu.wheel ? 1 : 0, shocks: iu.shocks ? 1 : 0, bench: iu.bench ? 1 : 0};
  if (typeof iM.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(iM.color)) m.color = iM.color;
  if ('tape' in iM) m.tape = sInt(iM.tape, 0, 99, 1);
  if (sObj(d.veh) && ['alm', 'mosk', 'lada'].includes(d.veh.t)) {
    const v = d.veh;
    o.veh = {
      t: v.t,
      col: /^#[0-9a-fA-F]{6}$/.test(v.col) ? v.col : '#b9573c',
      seed: sInt(v.seed, 1, 9999, 1),
      rust: sInt(v.rust, 0, 40, 0)
    };
  }
  if (sObj(d.myCar) && o.veh) {
    const q = d.myCar;
    o.myCar = {
      x: sNum(q.x, 0, gx, GARAGE_Z.x),
      y: sNum(q.y, 0, gy, GARAGE_Z.y),
      a: sNum(q.a, -1e3, 1e3, 0),
      fuel: sNum(q.fuel, 0, 100, 100),
      brk: sNum(q.brk, 0, 100, 0)
    };
  }
  /* love interests */
  const im = sObj(d.mamas);
  if (im)
    for (const id of Object.keys(im)) {
      if (!sKey(id)) continue;
      const q = sObj(im[id]);
      if (!q) continue;
      const r = {};
      if (q.fl != null) r.fl = sInt(q.fl, 0, 9999, 0);
      if (q.dcd != null) r.dcd = sNum(q.dcd, 0, 1e4, 0);
      if (q.story != null) r.story = sInt(q.story, 0, 20, 0);
      if (q.qdone != null) r.qdone = q.qdone ? 1 : 0;
      o.mamas[id] = r;
    }
  /* fleet */
  if (Array.isArray(d.fleet))
    for (const f of d.fleet.slice(0, 8)) {
      const q = sObj(f);
      if (!q) continue;
      o.fleet.push({
        name: sText(q.name, 24) || 'Chofer',
        trips: sInt(q.trips, 0, big, 0),
        earn: sNum(q.earn, 0, big, 0),
        top: sNum(q.top, 0, big, 0),
        t: sNum(q.t, 0, big, 0),
        cost: sNum(q.cost, 0, big, 0)
      });
    }
  /* passengers and mission in progress */
  if (Array.isArray(d.pax))
    o.pax = d.pax
      .slice(0, 10)
      .map(sObj)
      .filter(Boolean)
      .map(q => ({
        dest: sInt(q.dest, 0, paradas.length - 1, -1),
        fare: sNum(q.fare, 0, 1e4, 0),
        est: sNum(q.est, 1, 1e4, 60),
        t: sNum(q.t, 0, 1e5, 0),
        col: /^#[0-9a-fA-F]{6}$/.test(q.col) ? q.col : '#ffd166',
        bail: sNum(q.bail, 0, 1e4, 0),
        pig: !!q.pig
      }))
      .filter(q => q.dest >= 0);
  const sm = sObj(d.mission);
  if (sm && (MD[sm.id] || sm.id === 'rom')) {
    const sd = sObj(sm.d) || {},
      r = {id: sm.id, stage: sInt(sm.stage, 0, 6, 0), t: sNum(sm.t, 0, 1e6, 0), d: {}, chick: null, pts: []};
    const nn = (k, lo, hi, def) => {
      r.d[k] = sNum(sd[k], lo, hi, def);
    };
    switch (sm.id) {
      case 'gas':
        nn('cans', 0, 3, 0);
        break;
      case 'pig':
        nn('anx', 0, 100, 0);
        break;
      case 'blackout':
        nn('tl', 0, 1e3, 60);
        break;
      case 'chicken':
        r.d.caught = !!sd.caught;
        break;
      case 'wifi': {
        const sp = Array.isArray(sd.spots)
          ? sd.spots
              .slice(0, 4)
              .map(sObj)
              .filter(Boolean)
              .map(q => ({x: sNum(q.x, 0, gx, 0), y: sNum(q.y, 0, gy, 0)}))
          : [];
        if (sp.length < 4) r.bad = 1;
        r.d.spots = sp;
        r.d.live = sInt(sd.live, 0, 3, 0);
        nn('next', 0, 100, 20);
        nn('dl', 0, 2000, 0);
        nn('tl', 0, 1e3, 100);
        break;
      }
      case 'party':
        r.d.items = sMap(sd.items, 0, 1, ['rum', 'ice', 'music', 'food']);
        for (const k in r.d.items) r.d.items[k] = true;
        nn('iceT', 0, 200, 0);
        break;
      case 'repair':
        nn('parts', 0, 3, 0);
        break;
      case 'rom':
        if (!MAMAS.some(m => m.id === sd.mid)) r.bad = 1;
        r.d.mid = String(sd.mid);
        r.d.kind = ['flowers', 'serenade', 'gift'].includes(sd.kind) ? sd.kind : 'gift';
        nn('tl', 0, 1e3, 100);
        break;
    }
    const ck = sObj(sm.chick);
    if (ck) r.chick = {x: sNum(ck.x, 0, gx, 0), y: sNum(ck.y, 0, gy, 0)};
    if (Array.isArray(sm.pts))
      for (const q of sm.pts.slice(0, 14)) {
        const p = sObj(q);
        if (!p || !PT_KINDS.includes(p.kind)) continue;
        const e = {
          kind: p.kind,
          x: sNum(p.x, 0, gx, 0),
          y: sNum(p.y, 0, gy, 0),
          label: sLabel(p.label, 60),
          r: sNum(p.r, 10, 100, 34)
        };
        if (p.price != null) e.price = sNum(p.price, 1, 999, 50);
        if (p.hag != null) e.hag = !!p.hag;
        if (p.item != null && ['rum', 'ice', 'music', 'food'].includes(p.item)) e.item = p.item;
        if (p.mishap != null) e.mishap = !!p.mishap;
        if (p.tried != null) e.tried = !!p.tried;
        if (p.i != null) e.i = sInt(p.i, 0, 3, 0);
        if (p.k != null) e.k = sInt(p.k, 0, 1, 0);
        if (typeof p.mid === 'string' && MAMAS.some(m => m.id === p.mid)) e.mid = p.mid;
        r.pts.push(e);
      }
    if (!r.bad) o.mission = r;
  }
  const ft = sObj(d.foot);
  if (ft) o.foot = {x: sNum(ft.x, 0, gx, GARAGE_Z.x), y: sNum(ft.y, 0, gy, GARAGE_Z.y)};
  if (d.zoom != null) o.zoom = sNum(d.zoom, 0.8, 2.2, 1.3);
  if (Array.isArray(d.wps))
    for (const w of d.wps.slice(0, 20)) {
      const q = sObj(w);
      if (q) o.wps.push({x: sNum(q.x, 0, gx, 0), y: sNum(q.y, 0, gy, 0), label: sText(q.label, 40)});
    }
  return o;
}
const prepareSave = d => {
  try {
    return sanitizeSave(migrateSave(d));
  } catch (e) {
    return null;
  }
};
/* ----- mission and passengers in the save ----- */
const PT_KINDS = [
  'gas',
  'pigyard',
  'pkg',
  'deliver',
  'clue',
  'seller',
  'house',
  'part',
  'orestes',
  'chickret',
  'florist',
  'cassette',
  'jeweller',
  'romgive'
];
function missionSnap() {
  const M = S.mission;
  if (!M) return null;
  const d = M.d,
    sd = {};
  switch (M.id) {
    case 'gas':
      sd.cans = d.cans;
      break;
    case 'pig':
      sd.anx = d.anx || 0;
      break;
    case 'blackout':
      sd.tl = d.tl;
      break;
    case 'chicken':
      sd.caught = !!d.caught;
      break;
    case 'wifi':
      sd.spots = d.spots.map(q => ({x: q.x, y: q.y}));
      sd.live = d.live;
      sd.next = d.next;
      sd.dl = d.dl;
      sd.tl = d.tl;
      break;
    case 'party':
      sd.items = d.items;
      sd.iceT = d.iceT;
      break;
    case 'repair':
      sd.parts = d.parts;
      break;
    case 'rom':
      sd.mid = d.m.id;
      sd.kind = d.kind;
      sd.tl = d.tl;
      break;
  }
  return {
    id: M.id,
    stage: M.stage,
    t: M.t,
    d: sd,
    chick: M.id === 'chicken' && d.chicken && !d.caught ? {x: d.chicken.x, y: d.chicken.y} : null,
    pts: S.mpts.map(o => ({
      kind: o.kind,
      x: o.x,
      y: o.y,
      label: o.label,
      r: o.r,
      price: o.price,
      hag: o.hag,
      item: o.item,
      mishap: o.mishap,
      tried: o.tried,
      i: o.i,
      k: o.k,
      mid: o.follow ? o.follow.id : undefined
    }))
  };
}
function paxSnap() {
  return me.pax
    .filter(p => !p.date)
    .map(p => ({
      dest: paradas.indexOf(p.dest),
      fare: p.fare,
      est: p.est,
      t: p.t,
      col: p.col,
      bail: p.bail,
      pig: !!p.pig
    }))
    .filter(p => p.dest >= 0);
}
function restoreMission(sm) {
  if (!sm) return;
  const id = sm.id;
  let d;
  if (id === 'rom') {
    const m = MAMAS.find(x => x.id === sm.d.mid);
    if (!m) return;
    MD.rom = {title: _t('Romance: {0}', m.name), rew: 0};
    d = {m, kind: sm.d.kind, tl: sm.d.tl};
  } else d = Object.assign({}, sm.d);
  S.mission = {id, stage: sm.stage, t: sm.t, d};
  S.mpts = [];
  if (id === 'blackout') S.blackout = true;
  if (id === 'chicken') {
    d.names = CHICKEN.names;
    d.lines = CHICKEN.lines;
    if (sm.chick) spawnChicken(sm.chick.x, sm.chick.y);
  }
  if (id === 'wifi') d.spots = d.spots.map(q => Object.assign({}, q));
  if (id === 'party') d.sellers = [];
  for (const q of sm.pts) {
    const ex = {r: q.r};
    for (const k of ['price', 'hag', 'item', 'mishap', 'tried', 'i', 'k']) if (q[k] !== undefined) ex[k] = q[k];
    if (q.mid) ex.follow = MAMAS.find(x => x.id === q.mid);
    if (q.mid && !ex.follow) continue;
    mkPt(q.kind, q, q.label, ex);
  }
}
function snapshot() {
  const S_KEYS = [
    'money',
    'permit',
    'clock',
    'delivered',
    'earned',
    'lost',
    'fleetEarn',
    'won',
    'shortage',
    'startHour',
    'station',
    'voice',
    'done',
    'rep',
    'aff',
    'inv',
    'style',
    'sown',
    'cleanDates',
    'dates',
    'props',
    'rentAcc',
    'jails',
    'achv',
    'miniMode',
    'hotT',
    'chopKnown'
  ];
  const o = {
    v: SAVE_VER,
    t: Date.now(),
    ch: {name: CH.name, g: CH.g, sk: CH.sk, hc: CH.hc},
    S: {},
    me: {},
    mamas: {},
    fleet: [],
    zoom: Z,
    veh: me.stolen ? {t: me.stolen.t, col: me.stolen.col, seed: me.stolen.seed, rust: me.stolen.rust || 0} : null,
    myCar: S.myCar ? {x: S.myCar.x, y: S.myCar.y, a: S.myCar.a, fuel: S.myCar.fuel, brk: S.myCar.brk} : null,
    wps: (S.wps || []).map(w => ({x: w.x, y: w.y, label: w.label}))
  };
  S_KEYS.forEach(k => {
    if (S[k] !== undefined) o.S[k] = S[k];
  });
  ['x', 'y', 'a', 'brk', 'fuel', 'engine', 'own', 'up', 'color', 'tape'].forEach(k => (o.me[k] = me[k]));
  if (S.foot) {
    o.foot = {x: S.foot.x, y: S.foot.y};
  }
  o.mission = missionSnap();
  o.pax = paxSnap();
  MAMAS.forEach(m => (o.mamas[m.id] = {fl: m.fl, dcd: m.dcd, story: m.story, qdone: m.qdone}));
  cars.forEach(c => {
    if (c.kind === 'fleet' && c.fs) o.fleet.push(Object.assign({}, c.fs));
  });
  return JSON.parse(JSON.stringify(o));
}
function readSave(k) {
  try {
    const r = localStorage.getItem(k);
    if (!r) return null;
    return prepareSave(JSON.parse(r));
  } catch (e) {
    return null;
  }
}
function writeSave(k) {
  try {
    localStorage.setItem(k, JSON.stringify(snapshot()));
    return true;
  } catch (e) {
    return false;
  }
}
function newestSave() {
  const a = readSave(SAVEK),
    b = readSave(AUTOK);
  return a && b ? (a.t >= b.t ? a : b) : a || b;
}
function saveGame() {
  if (S.mode !== 'play' && S.mode !== 'paused') return;
  const ok = writeSave(SAVEK);
  toast(
    ok ? 'Game saved.' : _t('Could not save (browser storage blocked or full). Use Export to file in the pause menu.'),
    ok ? 'good' : 'warn'
  );
  if (ok) {
    showSaved();
    if (S.date)
      setTimeout(
        () => toast(_t('Note: a date in progress is not saved. After loading, you start without it.'), 'warn'),
        700
      );
  }
  refreshSaveUI();
}
function applySave(d) {
  if (d.ch) {
    CH.name = String(d.ch.name || '').slice(0, 14);
    CH.g = d.ch.g === 'f' ? 'f' : 'm';
    CH.sk = d.ch.sk | 0;
    CH.hc = d.ch.hc | 0;
    try {
      localStorage.setItem('gta_char', JSON.stringify(CH));
    } catch (e) {}
    applyGender();
    retranslate();
  }
  Object.assign(S, d.S);
  S.heat = 0;
  S.chasing = 0;
  S.permitWas = S.permit;
  Object.assign(me, d.me, {vx: 0, vy: 0, pax: [], stall: null, cough: 0, prevT: 7});
  me.stolen = d.veh ? {t: d.veh.t, col: d.veh.col, seed: d.veh.seed, rust: d.veh.rust || 0} : null;
  refreshSprite();
  if (d.myCar) {
    const spr = ownSprite(),
      o = d.myCar,
      own = parkedEntry(o.x, o.y, o.a, spr, {kind: 'mine'});
    cars.push(own);
    S.myCar = {x: o.x, y: o.y, a: o.a, fuel: o.fuel, brk: o.brk, ent: own};
  }
  MAMAS.forEach(m => {
    const q = d.mamas && d.mamas[m.id];
    if (q) Object.assign(m, q);
  });
  (d.fleet || []).forEach(fs => {
    const c = newCar('fleet');
    initFleet(c, fs.cost);
    Object.assign(c.fs, fs);
    if (placeOnRoad(c, 0)) cars.push(c);
  });
  S.wps = d.wps || [];
  if (d.zoom) setZoom(d.zoom);
  setMini && setMini();
  S.foot = d.foot ? {x: d.foot.x, y: d.foot.y, ph: 0, mv: 0, stun: 0, face: 1} : null;
  me.pax = (d.pax || []).map(p => ({
    dest: paradas[p.dest],
    fare: p.fare,
    est: p.est,
    t: p.t,
    col: p.col,
    bail: p.bail,
    pig: p.pig || undefined
  }));
  restoreMission(d.mission);
  S.cam.x = (S.foot || me).x;
  S.cam.y = (S.foot || me).y;
}
function loadGame(d) {
  if (!d) return false;
  ['pause', 'pull', 'talk', 'jump', 'jail', 'dance', 'rivals', 'garage', 'bigmap', 'win'].forEach(id => {
    const e = $(id);
    e && e.classList.add('hidden');
  });
  $('title').classList.add('hidden');
  $('hud').classList.remove('hidden');
  setup();
  applySave(d);
  if (!(S.station >= 0 && S.station < STATIONS.length)) S.station = 1;
  try {
    if (AU.ctx) AU.next = 0;
  } catch (e) {}
  S.mode = 'play';
  toast(_t('Game loaded. Your car is where you left it.'), 'good');
  return true;
}
function refreshSaveUI() {
  const a = readSave(SAVEK),
    n = newestSave();
  const lb = $('loadBtn'),
    cb = $('loadSaveBtn');
  if (lb) {
    lb.disabled = !a;
    lb.title = a ? _t('Saved {0}', new Date(a.t).toLocaleString()) : 'No manual save yet';
  }
  if (cb) {
    cb.classList.toggle('hidden', !n);
    if (n) cb.title = _t('Saved {0}', new Date(n.t).toLocaleString());
  }
}
let autoWarned = false;
function showSaved() {
  const e = $('saveInd');
  e.textContent = _t('💾 Saved');
  e.classList.remove('hidden');
  e.style.animation = 'none';
  void e.offsetWidth;
  e.style.animation = '';
  clearTimeout(showSaved.t);
  showSaved.t = setTimeout(() => e.classList.add('hidden'), 2100);
}
function autoSave() {
  const ok = writeSave(AUTOK);
  if (ok) showSaved();
  else if (!autoWarned) {
    autoWarned = true;
    toast(_t('Autosave failed: browser storage is blocked or full. Use Export to file in the pause menu.'), 'warn');
  }
  return ok;
}
setInterval(() => {
  if (S.mode === 'play' && !S.date && $('pull').classList.contains('hidden')) autoSave();
}, 60000);
