/* ==================== save / load (localStorage) ==================== */
// Save and load. Two localStorage slots: SAVEK (manual save) and AUTOK (autosave every 60 s).
// A save is plain JSON made by snapshot() and always passes through prepareSave() before use.
// Uses S, me, CH, MAMAS, cars, paradas, MD and setup(). 35-character.js calls prepareSave, snapshot,
// loadGame, writeSave, readSave, newestSave and refreshSaveUI (file import/export, load buttons); 36-main.js exposes some of them.
// localStorage keys: manual save slot and autosave slot.
const SAVEK = 'gta_almendrones_save_v1',
  AUTOK = 'gta_almendrones_auto_v1';
/* ---- save validation and migration ----
   Every save (browser storage or imported file) goes through prepareSave() before the game touches it:
   migrateSave() upgrades old versions, sanitizeSave() whitelists keys and clamps every value. */
// Current save format version. Bump it and add an entry to SAVE_MIGRATIONS when the format changes.
const SAVE_VER = 2;
/* SAVE_MIGRATIONS[n]=d=>d upgrades a version n save to version n+1.
   1 to 2: NB block rows were added in the north, so every saved y position moves south by NB * P * TS pixels
   (player car, parked own car, on foot, waypoints, and the mission's points, spots and chicken). The values are not
   validated here: sanitizeSave clamps them afterwards. */
const SAVE_MIGRATIONS = {
  1: d => {
    const dy = NB * P * TS,
      sh = o => {
        if (o && typeof o === 'object' && typeof o.y === 'number') o.y += dy;
      },
      list = a => (Array.isArray(a) ? a : []);
    sh(d.me);
    sh(d.myCar);
    sh(d.foot);
    list(d.wps).forEach(sh);
    const m = d.mission;
    if (m && typeof m === 'object') {
      sh(m.chick);
      list(m.pts).forEach(sh);
      if (m.d && typeof m.d === 'object') list(m.d.spots).forEach(sh);
    }
    return d;
  }
};
/**
 * Upgrades a parsed save to SAVE_VER by running the SAVE_MIGRATIONS steps in order.
 * @param {*} d Parsed JSON of unknown shape.
 * @returns {Object|null} The upgraded save, or null if it is not an object or its version is missing, unknown or newer.
 */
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
/**
 * Sanitizer: coerces v to a finite number clamped to [lo, hi].
 * @param {*} v Raw value. @param {number} lo Minimum. @param {number} hi Maximum. @param {number} def Used when v is not a finite number.
 * @returns {number}
 */
const sNum = (v, lo, hi, def) => {
  v = Number(v);
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
};
/**
 * Sanitizer: like sNum but rounded to an integer.
 * @param {*} v Raw value. @param {number} lo Minimum. @param {number} hi Maximum. @param {number} def Fallback.
 * @returns {number}
 */
const sInt = (v, lo, hi, def) => Math.round(sNum(v, lo, hi, def));
/**
 * Sanitizer: returns o only if it is a plain object (not null, not an array).
 * @param {*} o Raw value.
 * @returns {Object|null}
 */
const sObj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : null);
/**
 * Sanitizer: true if k is a safe object key (1 to 32 letters, digits, underscore or dash).
 * @param {string} k Key from the save file.
 * @returns {boolean}
 */
const sKey = k => /^[A-Za-z0-9_-]{1,32}$/.test(k);
/**
 * Sanitizer: turns v into a string with HTML-sensitive characters, quotes and control characters removed, cut to n characters.
 * @param {*} v Raw value. @param {number} n Maximum length.
 * @returns {string}
 */
const sText = (v, n) =>
  String(v == null ? '' : v)
    .replace(/[<>&"'`\u0000-\u001f]/g, '')
    .slice(0, n);
/**
 * Sanitizer for labels: like sText but keeps apostrophes (so names such as "Chicho's" survive).
 * @param {*} v Raw value. @param {number} n Maximum length.
 * @returns {string}
 */
const sLabel = (v, n) =>
  String(v == null ? '' : v)
    .replace(/[<>&"`\u0000-\u001f]/g, '')
    .slice(0, n); /* like sText but keeps apostrophes */
/**
 * Sanitizer for a flat map of numbers (flags, counters, inventory). Drops bad keys and non-numeric values, clamps the rest.
 * @param {*} o Raw object. @param {number} lo Minimum value. @param {number} hi Maximum value.
 * @param {string[]} [allowed] If given, only these keys are kept.
 * @returns {Object<string, number>}
 */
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
/**
 * Builds a clean save from untrusted data: copies only known keys, clamps every number, validates colors and ids.
 * Keys missing from the input stay missing in the output; setup() supplies the defaults for them on load.
 * @param {Object|null} d A save already upgraded by migrateSave().
 * @returns {Object|null} The cleaned save, or null if the S or me sections are missing.
 * Uses: SAVE_VER, STYLE, ENG, MD, MAMAS, PT_KINDS, paradas, GARAGE_Z, WPX, HPX (read only).
 */
function sanitizeSave(d) {
  const iS = sObj(d && d.S),
    iM = sObj(d && d.me);
  if (!iS || !iM) return null;
  const o = {
    v: SAVE_VER,
    t: sNum(d.t, 0, 8.64e15, Date.now()),
    S: {},
    me: {},
    mamas: {},
    fleet: [],
    rivals: [],
    wps: []
  };
  const ic = sObj(d.ch);
  if (ic)
    o.ch = {name: sText(ic.name, 14), g: ic.g === 'f' ? 'f' : 'm', sk: sInt(ic.sk, 0, 5, 2), hc: sInt(ic.hc, 0, 5, 0)};
  /* game state: only keys present in the file are kept, the rest come from setup() */
  // nums: allowed [min, max] for each numeric S field. Times are in seconds; hotT, permit and shortage are timers.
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
      favor: [0, 99],
      limoGiven: [0, 1],
      cigar: [0, 1],
      paperD: [0, 1e6],
      dayLast: [1, 1e6],
      cleanDates: [0, 1e6],
      dates: [0, 1e6],
      rentAcc: [0, 1e6],
      jails: [0, 1e6]
    };
  for (const k in nums) if (k in iS) o.S[k] = sNum(iS[k], nums[k][0], nums[k][1], 0);
  if ('startHour' in iS) o.S.startHour = sInt(iS.startHour, 0, 23, 9);
  if ('station' in iS) o.S.station = sInt(iS.station, 0, 99, 1);
  if ('miniMode' in iS) o.S.miniMode = sInt(iS.miniMode, 0, 2, 0);
  if ('gasStock' in iS) o.S.gasStock = sMap(iS.gasStock, 0, 100);
  if (Array.isArray(iS.dl))
    o.S.dl = iS.dl
      .slice(-16)
      .map(r => (Array.isArray(r) ? r.slice(0, 8).map(v => sNum(v, 0, big, 0)) : null))
      .filter(r => r && r.length === 8);
  if (Array.isArray(iS.plog))
    o.S.plog = iS.plog
      .slice(-40)
      .map(r => (Array.isArray(r) ? [sNum(r[0], 0, 1e6, 0), sText(r[1], 200), sText(r[2], 200)] : null))
      .filter(Boolean);
  if (typeof iS.horn === 'string' && HORN_DEFS[iS.horn]) o.S.horn = iS.horn;
  if (typeof iS.exh === 'string' && EXHAUST[iS.exh]) o.S.exh = iS.exh;
  if ('horns' in iS) o.S.horns = sMap(iS.horns, 0, 1, Object.keys(HORN_DEFS));
  if ('exhs' in iS) o.S.exhs = sMap(iS.exhs, 0, 1, Object.keys(EXHAUST));
  if (o.S.horns) o.S.horns[o.S.horn || 'std'] = 1;
  if (o.S.exhs) o.S.exhs[o.S.exh || 'std'] = 1;
  if ('chopKnown' in iS) o.S.chopKnown = !!iS.chopKnown;
  if ('duck' in iS) o.S.duck = iS.duck ? 1 : 0;
  if ('won' in iS) o.S.won = !!iS.won;
  if ('ended' in iS) o.S.ended = !!iS.ended;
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
  // Owned engines: only known engine ids, and the equipped engine always counts as owned.
  m.own = sMap(iM.own, 0, 1, Object.keys(ENG));
  m.own[m.engine] = 1;
  const iu = sObj(iM.up) || {};
  m.up = {wheel: iu.wheel ? 1 : 0, shocks: iu.shocks ? 1 : 0, bench: iu.bench ? 1 : 0};
  if (typeof iM.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(iM.color)) m.color = iM.color;
  if ('tape' in iM) m.tape = sInt(iM.tape, 0, 99, 1);
  if (sObj(d.veh) && ['alm', 'mosk', 'lada', 'truck', 'moto', 'ural', 'cart', 'love', 'limo'].includes(d.veh.t)) {
    const v = d.veh;
    o.veh = {
      t: v.t,
      col: /^#[0-9a-fA-F]{6}$/.test(v.col) ? v.col : '#b9573c',
      seed: sInt(v.seed, 1, 9999, 1),
      rust: sInt(v.rust, 0, 40, 0),
      owned: v.owned ? 1 : undefined
    };
  }
  // Cars stored in the garage car park (at most STASH_MAX).
  o.stash = (Array.isArray(d.stash) ? d.stash : [])
    .slice(0, STASH_MAX + 7)
    .map(sObj)
    .filter(q => q && ['alm', 'mosk', 'lada', 'truck', 'moto', 'ural', 'cart', 'love', 'limo'].includes(q.t))
    .map(q => ({
      t: q.t,
      col: /^#[0-9a-fA-F]{6}$/.test(q.col) ? q.col : '#b9573c',
      seed: sInt(q.seed, 1, 9999, 1),
      rust: sInt(q.rust, 0, 40, 0),
      fuel: sNum(q.fuel, 0, 100, 50),
      brk: sNum(q.brk, 0, 7, 0),
      owned: q.owned ? 1 : undefined,
      home: ['casa', 'casona', 'villa'].includes(q.home) ? q.home : undefined
    }))
    .filter(q => !q.home || HOME_SLOTS[q.home]);
  // The parked own car is only kept together with a valid stolen-car record (o.veh).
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
  /* rival drivers' stats (at most 8, in car order) */
  if (Array.isArray(d.rivals))
    for (const f of d.rivals.slice(0, 8)) {
      const q = sObj(f);
      if (!q) continue;
      o.rivals.push({
        name: sText(q.name, 24) || 'Chofer',
        fares: sInt(q.fares, 0, big, 0),
        earn: sNum(q.earn, 0, big, 0),
        stolen: sInt(q.stolen, 0, big, 0),
        top: sNum(q.top, 0, big, 0),
        t: sNum(q.t, 0, big, 0)
      });
    }
  /* passengers and mission in progress */
  // At most 10 passengers; an entry whose destination stop index is out of range is dropped.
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
        pig: !!q.pig,
        trait: TRAITS.includes(q.trait) ? q.trait : undefined,
        // a tour: stop numbers (3 of them), the stop the tourist is heading for, photos taken and fees already paid
        route:
          Array.isArray(q.route) &&
          q.route.length === 3 &&
          q.route.every(r => Number.isInteger(r) && r >= 0 && r < paradas.length)
            ? q.route
            : undefined,
        leg: sInt(q.leg, 0, 2, 0),
        sights: sInt(q.sights, 0, 2, 0),
        paid: sNum(q.paid, 0, 1e4, 0)
      }))
      .filter(q => q.dest >= 0);
  // Mission in progress. Per-mission fields are whitelisted in the switch below. r.bad marks a mission that cannot be restored (wifi with fewer than 4 spots, romance with an unknown love interest) and it is then dropped.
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
/**
 * Full validation pipeline for a save from storage or a file: migrateSave, then sanitizeSave.
 * @param {*} d Parsed JSON.
 * @returns {Object|null} A clean save, or null if anything fails.
 */
const prepareSave = d => {
  try {
    return sanitizeSave(migrateSave(d));
  } catch (e) {
    return null;
  }
};
/* ----- mission and passengers in the save ----- */
// Mission point kinds that may appear in a save (matches the kinds used by mkPt).
const PT_KINDS = [
  'gas',
  'laststop',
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
/**
 * Serializes the active mission (S.mission) and its map points (S.mpts) for the save.
 * Only the data each mission type needs is copied; handlers are rebuilt from the kind in restoreMission.
 * @returns {Object|null} Null when no mission is active.
 * Uses: S.mission, S.mpts.
 */
function missionSnap() {
  const M = S.mission;
  if (!M || ['balsero', 'radio', 'photo'].includes(M.id)) return null; // these three start again after a load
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
/**
 * Serializes the passengers in the car as plain data, with the destination stored as an index into paradas.
 * Passengers on a date (p.date) are left out, which is why a date in progress is not saved.
 * @returns {Object[]}
 * Uses: me.pax, paradas.
 */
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
      pig: !!p.pig,
      trait: p.trait,
      route: p.route ? p.route.map(r => paradas.indexOf(r)) : undefined,
      leg: p.route ? p.leg : undefined,
      sights: p.route ? p.sights : undefined,
      paid: p.route ? p.paid : undefined
    }))
    .filter(p => p.dest >= 0 && (!p.route || p.route.every(r => r >= 0)));
}
/**
 * Rebuilds S.mission, S.mpts and mission side effects (blackout flag, chicken, wifi spots) from a sanitized saved mission.
 * Mission points are recreated through mkPt.
 * @param {Object|null} sm Mission section of a sanitized save.
 * Uses/changes: S.mission, S.mpts, S.blackout, MD.rom.
 */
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
/**
 * Builds the save object from the live game state (version, time, character, S, player car, love interests, fleet, mission, passengers).
 * @returns {Object} A deep copy that is safe to JSON.stringify.
 * Uses: S, me, CH, MAMAS, cars, Z.
 */
function snapshot() {
  // Fields of S that are saved. Keep in sync with the nums table and the other S fields in sanitizeSave.
  const S_KEYS = [
    'money',
    'permit',
    'clock',
    'delivered',
    'earned',
    'lost',
    'fleetEarn',
    'won',
    'ended',
    'shortage',
    'gasStock',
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
    'favor',
    'limoGiven',
    'horn',
    'horns',
    'exh',
    'exhs',
    'cigar',
    'paperD',
    'dayLast',
    'dl',
    'plog',
    'chopKnown',
    'duck'
  ];
  const o = {
    v: SAVE_VER,
    t: Date.now(),
    ch: {name: CH.name, g: CH.g, sk: CH.sk, hc: CH.hc},
    S: {},
    me: {},
    mamas: {},
    fleet: [],
    rivals: [],
    stash: S.stash.map(q => Object.assign({}, q)),
    zoom: Z,
    veh: me.stolen
      ? {t: me.stolen.t, col: me.stolen.col, seed: me.stolen.seed, rust: me.stolen.rust || 0, owned: me.stolen.owned}
      : null,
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
    if (c.kind === 'rival' && c.st) o.rivals.push(Object.assign({}, c.st));
  });
  rivPend.forEach(p => o.rivals.push(Object.assign({}, p.st)));
  // Round trip through JSON to detach the result from live objects.
  return JSON.parse(JSON.stringify(o));
}
/**
 * Reads and validates one localStorage slot.
 * @param {string} k SAVEK or AUTOK.
 * @returns {Object|null} A clean save, or null if empty, unreadable or invalid.
 */
function readSave(k) {
  try {
    const r = localStorage.getItem(k);
    if (!r) return null;
    return prepareSave(JSON.parse(r));
  } catch (e) {
    return null;
  }
}
/**
 * Writes the current game to one localStorage slot.
 * @param {string} k SAVEK or AUTOK.
 * @returns {boolean} False if storage is blocked or full.
 */
function writeSave(k) {
  try {
    localStorage.setItem(k, JSON.stringify(snapshot()));
    return true;
  } catch (e) {
    return false;
  }
}
/**
 * Picks the newer of the manual and the autosave by timestamp.
 * @returns {Object|null} A clean save, or null if neither exists.
 */
function newestSave() {
  const a = readSave(SAVEK),
    b = readSave(AUTOK);
  return a && b ? (a.t >= b.t ? a : b) : a || b;
}
/**
 * Manual save: writes SAVEK, shows a toast and the saved indicator, and warns that a date in progress is not saved.
 * Does nothing unless the game is in play or paused mode.
 * Uses: S.mode, S.date.
 */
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
/**
 * Applies a sanitized save to a freshly set-up game: character, S, player car, parked car, love interests, fleet, waypoints, on-foot position, passengers and mission.
 * Transient state (velocity, heat, stall) is reset rather than restored.
 * @param {Object} d Result of prepareSave().
 * Changes: CH, S, me, cars, MAMAS, setup state. Writes the character to localStorage (gta_char).
 */
function applySave(d) {
  if (d.ch) {
    CH.name = cleanName(d.ch.name);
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
  removeAurelio();
  ensureAurelio();
  S.heat = 0;
  S.chasing = 0;
  S.permitWas = S.permit;
  Object.assign(me, d.me, {vx: 0, vy: 0, pax: [], stall: null, cough: 0, prevT: 7});
  me.stolen = d.veh ? {t: d.veh.t, col: d.veh.col, seed: d.veh.seed, rust: d.veh.rust || 0, owned: d.veh.owned} : null;
  S.stash = d.stash || [];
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
  // Rival drivers keep their names, fares and earnings: the saved records go to the rival cars in order.
  const rv = cars.filter(c => c.kind === 'rival');
  (d.rivals || []).forEach((st, i) => {
    if (!rv[i]) return;
    if (!rv[i].st) initRival(rv[i]);
    Object.assign(rv[i].st, st);
  });
  S.wps = d.wps || [];
  if (d.zoom) setZoom(d.zoom);
  setPropBays();
  S.apagonT = 0;
  if (S.carn) endCarnival();
  if (S.escort) endEscort();
  S.heli = null;
  S.heliSees = false;
  setMini && setMini();
  S.foot = d.foot ? {x: d.foot.x, y: d.foot.y, ph: 0, mv: 0, stun: 0, face: 1} : null;
  me.pax = (d.pax || []).map(p => ({
    dest: paradas[p.dest],
    fare: p.fare,
    est: p.est,
    t: p.t,
    col: p.col,
    bail: p.bail,
    pig: p.pig || undefined,
    trait: p.trait,
    rough: 0,
    route: p.route ? p.route.map(r => paradas[r]) : undefined,
    leg: p.route ? p.leg : 0,
    sights: p.sights || 0,
    paid: p.paid || 0
  }));
  me.pax.forEach(p => {
    if (p.route) p.dest = p.route[p.leg]; // the saved destination is the stop the tourist is heading for
  });
  restoreMission(d.mission);
  S.cam.x = (S.foot || me).x;
  S.cam.y = (S.foot || me).y;
}
/**
 * Starts a loaded game: hides the menus, runs setup() for defaults, then applySave().
 * @param {Object|null} d Sanitized save.
 * @returns {boolean} False if d is empty.
 * Uses/changes: S.mode, S.station, AU.next.
 */
function loadGame(d) {
  if (!d) return false;
  ['pause', 'pull', 'talk', 'jump', 'jail', 'dance', 'rivals', 'paper', 'garage', 'bigmap', 'win'].forEach(id => {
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
/**
 * Updates the Load button (manual save) and the title-screen continue button (newest save), including their tooltips.
 * Uses: SAVEK, AUTOK via readSave and newestSave.
 */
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
// True after the first autosave failure warning, so the toast is shown only once.
let autoWarned = false;
/**
 * Flashes the "Saved" indicator for about 2.1 seconds.
 * Uses: the #saveInd element and showSaved.t as the hide timer.
 */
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
/**
 * Writes the autosave slot; on failure warns once per session.
 * @returns {boolean} True if written.
 */
function autoSave() {
  const ok = writeSave(AUTOK);
  if (ok) showSaved();
  else if (!autoWarned) {
    autoWarned = true;
    toast(_t('Autosave failed: browser storage is blocked or full. Use Export to file in the pause menu.'), 'warn');
  }
  return ok;
}
// Autosave once a minute while playing, but not during a date or while the police pull-over panel is open.
setInterval(() => {
  if (S.mode === 'play' && !S.date && $('pull').classList.contains('hidden')) autoSave();
}, 60000);
