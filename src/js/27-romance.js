/* ==================== romance, style, homes ==================== */
/*
 * Romance layer: reputation and titles, wardrobe (style) and charisma, gifts, homes for sale,
 * the "mamacitas" (love interests: schedules, compliments, drama, gifts, chat), the dance
 * minigame, dates, romance missions, and drawing of venues/homes/love interests.
 * Depends on shared state S, me, cars, peds, NPCS, VEN, takeSpot, showTalk/toast, sfx helpers.
 * Called from: 25-npcs.js (menus), 31-update.js (updateRomance), 32-render.js (draw*),
 * 24-missions.js, 16-passengers.js, 15-player.js (date hooks), 34-input.js and 36-main.js.
 */
// ---- reputation ----
// Reputation titles: [minimum S.rep, title]. S.rep runs 0..130; index 5 is the top title.
const REPT = [
  [0, 'Desconocido'],
  [8, 'Piropeador'],
  [20, 'Conquistador'],
  [40, 'Casanova del Barrio'],
  [65, 'Don Juan de La Habana'],
  [100, 'El Rey de las Mamacitas']
];
// ---- perks: how reputation, love interests and homes help the taxi business ----
/**
 * Bonuses the player has earned outside the cab, as fractions between 0 and 1:
 *  tip   - extra tip on every fare, 3% of the fare per reputation rank (0 to 15%);
 *  bribe - discount on bribes, 10% per love interest with affection 50 or more ("a friend at the station"), at most 40%;
 *  fine  - discount on the fine after an arrest, 10% per home tier ("a lawyer next door"), at most 50%.
 * @returns {{tip:number, bribe:number, fine:number, friends:number}} friends is the number of love interests counted.
 * Uses: S.rep (through repIdx), S.aff, MAMAS, ownTier().
 */
function perks() {
  const friends = MAMAS.filter(m => (S.aff[m.id] || 0) >= 50).length;
  return {
    tip: 0.03 * repIdx(),
    bribe: Math.min(0.4, 0.1 * friends),
    fine: Math.min(0.5, 0.1 * ownTier()),
    friends
  };
}
/**
 * Short text for the HUD and the pause screen listing the active perks, or '' when there are none.
 * @returns {string} e.g. 'Tips +6% · Bribes -10%'.
 */
function perkText() {
  const p = perks(),
    pc = x => Math.round(x * 100),
    out = [];
  if (p.tip > 0) out.push(_t('Tips +{0}%', pc(p.tip)));
  if (p.bribe > 0) out.push(_t('Bribes -{0}%', pc(p.bribe)));
  if (p.fine > 0) out.push(_t('Fines -{0}%', pc(p.fine)));
  return out.join(' · ');
}
/**
 * Index into REPT of the title that S.rep currently reaches.
 * @returns {number} 0..5
 * Uses: S.rep
 */
const repIdx = () => {
  let k = 0;
  REPT.forEach((r, i) => {
    if (S.rep >= r[0]) k = i;
  });
  return k;
};
/**
 * Display name of the player's current reputation title.
 * @returns {string}
 */
const repTitle = () => REPT[repIdx()][1];
/**
 * Changes reputation (clamped to 0..130), toasts a new title when the rank goes up, and
 * grants the "Rey" achievement on reaching the top title.
 * @param {number} n Amount to add (may be negative).
 * Uses/changes: S.rep, S.achv.rey
 */
function addRep(n) {
  const b = repIdx();
  S.rep = clamp(S.rep + n, 0, 130);
  const a = repIdx();
  if (a > b) {
    toast(_t('New title: {0}', REPT[a][1]), 'good');
    if (a === 5 && !S.achv.rey) {
      S.achv.rey = 1;
      achieve('El Rey de las Mamacitas', 'Reputation maxed out. Havana bows.');
    }
  }
}
/**
 * Shows the achievement banner for about 5.2 seconds and plays the cash and board sounds.
 * @param {string} t Title line (inserted as HTML).
 * @param {string} s Small subtitle line (inserted as HTML).
 * Uses/changes: #achv element, S.achT (timer id)
 */
function achieve(t, s) {
  const e = $('achv');
  e.innerHTML = '🏆 <b>' + t + '</b><br><small>' + s + '</small>';
  e.classList.remove('hidden');
  clearTimeout(S.achT);
  S.achT = setTimeout(() => e.classList.add('hidden'), 5200);
  sfxCash();
  sfxBoard();
}
// Exposed on window so 19-heat.js (loaded earlier) can call it.
window.__addRep = addRep;
// ---- wardrobe ----
// Clothing catalogue per slot: [slot label, [[item name, price in $, charisma bonus], ...]].
// Index 0 of each list is the free default; S.style[slot] holds the equipped index.
const STYLE = {
  shirt: [
    'Shirts',
    [
      ['Old work shirt', 0, 0],
      ['White guayabera', 60, 2],
      ['Red silk shirt', 90, 3],
      ['Linen suit', 200, 5]
    ]
  ],
  hair: [
    'Hairstyles',
    [
      ['Messy', 0, 0],
      ['Sharp fade', 20, 1],
      ['Afro', 25, 1],
      ['Pomade quiff', 40, 2]
    ]
  ],
  shades: [
    'Sunglasses',
    [
      ['None', 0, 0],
      ['Fake Ray-Bans', 35, 1],
      ['Gold aviators', 90, 2]
    ]
  ],
  hat: [
    'Hats',
    [
      ['None', 0, 0],
      ['Cap', 15, 0],
      ['Panama hat', 45, 1]
    ]
  ],
  jewel: [
    'Jewellery',
    [
      ['None', 0, 0],
      ['Silver ring', 60, 1],
      ['Gold chain', 120, 2]
    ]
  ]
};
/**
 * Player charisma: sum of the equipped items' bonuses plus 1 per 12 reputation points.
 * @returns {number}
 * Uses: S.style, S.rep, STYLE
 */
function charisma() {
  let c = 0;
  for (const k in STYLE) c += STYLE[k][1][S.style[k]][2];
  return c + Math.floor(S.rep / 12);
}
/**
 * Highest tier (1..5) among owned properties, 0 if none. Adds to charisma checks.
 * @returns {number}
 * Uses: PROPS, S.props
 */
const ownTier = () => {
  let t = 0;
  PROPS.forEach(p => {
    if (S.props[p.id]) t = Math.max(t, p.tier);
  });
  return t;
};
/**
 * Draws the player's portrait (60x70 canvas pixels) from skin, hair colour, gender and the
 * equipped style items.
 * @param {HTMLCanvasElement} [cv] Target canvas; does nothing if missing.
 * Uses: S.style, CH (character choices), SKINS, HAIRS, FEM()
 */
function drawAvatar(cv) {
  if (!cv) return;
  const g = cv.getContext('2d'),
    s = S.style,
    SK = SKINS[CH.sk],
    SKD = SKINS[Math.min(5, CH.sk + 1)],
    HC = HAIRS[CH.hc];
  const R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  R(0, 0, 60, 70, '#3a2640');
  if (FEM()) R(12, 8, 36, 44, HC);
  if (s.hair === 2) {
    R(10, 4, 40, 14, HC);
    R(10, 14, 8, 16, HC);
    R(42, 14, 8, 16, HC);
  }
  R(12, 46, 36, 24, ['#8a8a7a', '#f4f0e0', '#c8223a', '#e9e2cf'][s.shirt]);
  if (s.shirt === 1) R(29, 46, 2, 24, '#ddd');
  if (s.shirt === 2) R(24, 46, 12, 5, '#9a1a2c');
  if (s.shirt === 3) {
    R(26, 46, 8, 24, '#444');
    R(29, 48, 2, 10, '#c33');
  }
  R(25, 40, 10, 8, SKD);
  R(18, 16, 24, 26, SK);
  R(23, 27, 3, 3, '#222');
  R(34, 27, 3, 3, '#222');
  R(26, 35, 8, 2, FEM() ? '#c8223a' : '#8a4a3a');
  if (FEM()) {
    R(22, 25, 5, 1, '#111');
    R(33, 25, 5, 1, '#111');
  }
  const hc = HC;
  if (s.hair === 0) {
    R(17, 12, 26, 8, hc);
    R(15, 16, 4, 10, hc);
    R(41, 16, 4, 8, hc);
  }
  if (s.hair === 1) {
    R(18, 12, 24, 6, hc);
    R(17, 16, 2, 6, '#3a2a2a');
    R(41, 16, 2, 6, '#3a2a2a');
  }
  if (s.hair === 3) {
    R(16, 6, 28, 12, hc);
    R(30, 2, 16, 8, hc);
    R(16, 14, 4, 10, hc);
  }
  if (s.shades) {
    const gold = s.shades === 2;
    R(20, 25, 20, 7, gold ? '#c9a227' : '#0a0a0a');
    R(21, 26, 8, 5, '#111');
    R(31, 26, 8, 5, '#111');
  }
  if (s.hat === 1) {
    R(15, 8, 30, 7, '#2a5a8a');
    R(15, 14, 36, 3, '#1d3f63');
  }
  if (s.hat === 2) {
    R(10, 13, 40, 4, '#efe2b0');
    R(18, 4, 24, 10, '#f4ead0');
    R(18, 11, 24, 3, '#444');
  }
  if (s.jewel === 2) for (let i = 0; i < 7; i++) R(22 + i * 2, 46 + (i < 4 ? i : 6 - i), 2, 2, '#ffd23f');
  if (s.jewel === 1) {
    R(46, 58, 6, 5, '#bbb');
    R(48, 59, 2, 2, '#7bd');
  }
}
/**
 * Tailor shop menu. Without a slot it lists the style categories; with a slot it lists the
 * items to buy or equip. Re-opens itself after each action ('keep').
 * @param {string} [slot] Key of STYLE ('shirt', 'hair', ...).
 * Uses/changes: S.money, S.sown (owned items, key slot+index), S.style
 */
function boutique(slot) {
  const av =
    '<canvas id="avc" width="60" height="70" style="float:left;margin:0 14px 6px 0;border:2px solid #000;width:96px;image-rendering:pixelated"></canvas>';
  if (!slot) {
    showTalk(
      _t('Sastre Lázaro — Moda y Estilo'),
      _t(
        '{0}"Un hombre con estilo abre todas las puertas… y algunos corazones."<br>Charisma: <b style="color:var(--yel)">{1}</b> (outfit + reputation)<br>Cash ${2}',
        av,
        charisma(),
        Math.floor(S.money)
      ),
      Object.keys(STYLE)
        .map(k => ({
          label: STYLE[k][0],
          fn: () => {
            boutique(k);
            return 'keep';
          }
        }))
        .concat([{label: 'Leave', pink: 1}])
    );
    drawAvatar($('avc'));
    return;
  }
  const nm = STYLE[slot][0],
    items = STYLE[slot][1];
  showTalk(
    nm,
    av + _t('Cash ${0}<br>Charisma: <b style="color:var(--yel)">{1}</b>', Math.floor(S.money), charisma()),
    items
      .map((it, i) => {
        const own = i === 0 || S.sown[slot + i],
          eq = S.style[slot] === i;
        return {
          label:
            _t(it[0]) +
            ' <small>(' +
            (eq ? _t('wearing') : own ? _t('equip') : '$' + it[1] + ' · +' + it[2]) +
            ')</small>',
          dis: eq || (!own && S.money < it[1]),
          fn: () => {
            if (!own) {
              S.money -= it[1];
              S.sown[slot + i] = 1;
              sfxCash();
            }
            S.style[slot] = i;
            boutique(slot);
            return 'keep';
          }
        };
      })
      .concat([
        {
          label: 'Back',
          pink: 1,
          fn: () => {
            boutique();
            return 'keep';
          }
        }
      ])
  );
  drawAvatar($('avc'));
}
// ---- gifts and florist ----
// Giftable items: key -> [name, price in $]. Counts are kept in S.inv[key].
const GIFTS = {
  flores: ['Roses', 12],
  ron: ['Bottle of rum', 18],
  perfume: ['Perfume', 25],
  casete: ['Cassette tape', 10],
  joya: ['Gold earrings', 60]
};
/**
 * Florist menu: buy one gift item at a time and add it to the inventory.
 * Uses/changes: S.money, S.inv
 */
function floristMenu() {
  showTalk(
    _t('Floristería y regalos'),
    _t(
      '"Flores, perfume, ron… todo para conquistar, mi hijo."<br>Cash ${0} · you carry: {1}',
      Math.floor(S.money),
      Object.keys(GIFTS)
        .map(k => _t(GIFTS[k][0]) + ' ×' + (S.inv[k] || 0))
        .join(', ')
    ),
    Object.keys(GIFTS)
      .map(k => ({
        label: _t(GIFTS[k][0]) + ' $' + GIFTS[k][1],
        dis: S.money < GIFTS[k][1],
        fn: () => {
          S.money -= GIFTS[k][1];
          S.inv[k] = (S.inv[k] || 0) + 1;
          sfxCash();
          floristMenu();
          return 'keep';
        }
      }))
      .concat([{label: 'Leave', pink: 1}])
  );
}
/* homes */
// Property catalogue: price in $, rent in $ per minute. Order sets the tier (1..5) in PROPS.
const PROPD = [
  {id: 'cuarto', n: 'Cuarto en un solar', price: 1200, rent: 3, desc: 'A tiny room in Centro Habana. A roof, mostly.'},
  {
    id: 'apto',
    n: 'Apartamento en el Vedado',
    price: 3500,
    rent: 9,
    desc: "Balcony, a working fan, and a view of somebody else's balcony."
  },
  {id: 'casa', n: 'Casa con portal', price: 8000, rent: 22, desc: 'Rocking chairs, a front porch and a loyal dog.'},
  {
    id: 'casona',
    n: 'Casona colonial, La Habana Vieja',
    price: 18000,
    rent: 50,
    desc: 'High ceilings, stained glass, questionable plumbing.'
  },
  {
    id: 'villa',
    n: 'Villa con piscina en Miramar',
    price: 40000,
    rent: 110,
    desc: 'A pool. In Havana. People will talk.'
  }
];
// Every home takes a whole ordinary block (8 x 8 building tiles), so it is part of the street and not stuck on a lot. The better
// the home, the more of the block is house and garden; the poor ones are a crowded yard.
const PROP_FP = [
  [8, 8],
  [8, 8],
  [8, 8],
  [8, 8],
  [8, 8]
];
// The drivable part of each home once it is yours (the gate opens): rectangles [column, row, width, rows] in lot tiles, row 0 being
// the one next to the sidewalk. A room and an apartment have no parking.
const PROP_BAYS = [
  null,
  null,
  [[3, 0, 2, 2]],
  [[2, 0, 4, 3]],
  [
    [3, 0, 2, 2],
    [2, 2, 4, 1]
  ]
];
/**
 * Finds the sites where a property of a given size fits: a straight sidewalk with road on the other side, and a free
 * rectangle of ordinary building tiles behind it (no park, plaza, garage, lane or landmark).
 * @param {number} w Width in tiles along the sidewalk. @param {number} dp Depth in tiles into the block.
 * @returns {Object[]} {x, y (pixels, middle of the front edge, on the sidewalk), d (unit vector to the road), w, dp}
 * Uses: SPOTS, tiles, SP, P, NB.
 */
function propSites(w, dp) {
  const out = [],
    lo = -Math.floor((w - 1) / 2);
  for (const s of SPOTS) {
    const nx = -s.d[0],
      ny = -s.d[1],
      ax = Math.abs(ny),
      ay = Math.abs(nx);
    let ok = true;
    for (let i = lo; i < lo + w && ok; i++) {
      if (
        tileAt(s.tx + ax * i, s.ty + ay * i) !== T.SIDE ||
        tileAt(s.tx + ax * i + s.d[0], s.ty + ay * i + s.d[1]) !== T.ROAD
      )
        ok = false;
      for (let j = 1; j <= dp && ok; j++) {
        const tx = s.tx + ax * i + nx * j,
          ty = s.ty + ay * i + ny * j;
        if (tileAt(tx, ty) !== T.BLDG) ok = false;
        // ordinary blocks only: not a special block, a park or a merged landmark (a Cuartería, a school...)
        const bk = Math.floor((tx - 4) / P) + ',' + Math.floor((ty - 4) / P);
        if (SP[bk] || SUPERUSED[bk]) ok = false;
      }
    }
    if (!ok) continue;
    // the middle of the front edge: half a tile off the spot when the width is even
    const sh = (lo * 2 + w - 1) / 2;
    out.push({x: s.x + ax * sh * TS, y: s.y + ay * sh * TS, d: s.d, w, dp});
  }
  return out;
}
// Properties placed in the world: PROPD plus a site (x/y = the front gate on the sidewalk), the lot size and tier (1-based index).
// The grander the home, the more room it needs, so the villa is placed first. Each is at least 170 px from the others,
// from the other fixed characters and from the pickup stops. The villa goes near the sea and the rest anywhere.
const PROPS = (() => {
  const rg = mulberry(4417),
    res = [];
  for (let i = PROPD.length - 1; i >= 0; i--) {
    const [w, dp] = PROP_FP[i];
    let c = propSites(w, dp).filter(
      s =>
        !USED.some(u => Math.hypot(u.x - s.x, u.y - s.y) < 70) &&
        !res.some(r => Math.hypot(r.x - s.x, r.y - s.y) < 170) &&
        !paradas.some(q => Math.hypot(q.x - s.x, q.y - s.y) < 60) &&
        Math.hypot(GARAGE_Z.x - s.x, GARAGE_Z.y - s.y) > 110 &&
        Math.hypot(CHOP_Z.x - s.x, CHOP_Z.y - s.y) > 110
    );
    if (i === 4) {
      const near = c.filter(s => s.y > MCH * TS - 14 * TS);
      if (near.length) c = near;
    }
    let site = c.length ? c[Math.floor(rg() * c.length)] : null;
    if (!site) {
      // no free site of this size: fall back to a sidewalk spot with a small building drawn on it
      const q = takeSpot(240);
      site = {x: q.x, y: q.y, d: q.d, w: 4, dp: 3};
    }
    USED.push(site);
    res[i] = Object.assign({}, PROPD[i], site, {tier: i + 1, bays: PROP_BAYS[i]});
  }
  return res;
})();
/**
 * Opens the gate of every home the player owns (its parking tiles become driveway, drivable and walkable) and closes the rest.
 * Uses/changes: tiles, S.props.
 */
function setPropBays() {
  for (const p of PROPS) {
    if (!p.bays) continue;
    const th = Math.atan2(p.d[0], -p.d[1]),
      co = Math.cos(th),
      si = Math.sin(th);
    for (const [i, r, wi, hr] of p.bays)
      for (let a = 0; a < wi; a++)
        for (let b = 0; b < hr; b++) {
          const u = (i + a) * 16 + 8 - p.w * 8,
            v = 8 + (r + b) * 16 + 8,
            tx = Math.floor((p.x + u * co - v * si) / TS),
            ty = Math.floor((p.y + u * si + v * co) / TS);
          if (tileAt(tx, ty) === T.BLDG || tileAt(tx, ty) === T.GARAGE)
            tiles[idx(tx, ty)] = S.props[p.id] ? T.GARAGE : T.BLDG;
        }
  }
}
// How many cars each home with a yard can keep (see homeGarage).
const HOME_SLOTS = {casa: 1, casona: 2, villa: 4};
/** The cars kept at one home. @param {object} p Entry of PROPS. */
const homeStash = p => S.stash.filter(v => v.home === p.id);
/**
 * Where a car stands in the yard of a home: the middle of its first parking area, and the heading of a car that drove in.
 * @param {object} p Entry of PROPS with bays. @returns {{x:number,y:number,a:number}} World pixels and angle.
 */
function propYard(p) {
  const th = Math.atan2(p.d[0], -p.d[1]),
    co = Math.cos(th),
    si = Math.sin(th),
    [i, r, wi, hr] = p.bays[0],
    u = (i + wi / 2) * 16 - p.w * 8,
    v = 8 + (r + hr / 2) * 16 + 4;
  return {x: p.x + u * co - v * si, y: p.y + u * si + v * co, a: Math.atan2(-p.d[1], -p.d[0])};
}
/**
 * The garage of a home with a yard: store the stolen car you drive (it is safe there: no heat, nobody can take it) and fetch the
 * cars kept at this home. Every home keeps its own cars (casa 1, casona 2, villa 4).
 * @param {object} p Entry of PROPS (owned, with bays). Uses/changes: S.stash, cars, S.
 */
function homeGarage(p) {
  const mine = homeStash(p),
    max = HOME_SLOTS[p.id],
    rows = [];
  if (me.stolen && !S.foot)
    rows.push({
      label: _t('Park this {0} here', modelName(me.stolen.t)),
      dis: mine.length >= max,
      fn: () => {
        storeCar(p);
      }
    });
  S.stash.forEach((v, i) => {
    if (v.home !== p.id) return;
    rows.push({
      label: _t('Fetch the {0} (fuel {1}%)', modelName(v.t), Math.round(v.fuel)),
      fn: () => {
        fetchCar(i);
      }
    });
  });
  showTalk(
    p.n,
    _t(
      'Your yard keeps {0} of {1} cars, safe from thieves and cops.{2}',
      mine.length,
      max,
      me.stolen || mine.length ? '' : _t('<br><i>Drive a stolen car in to park it here.</i>')
    ),
    rows.concat([{label: 'Leave', pink: 1}])
  );
}
/**
 * Buys a property if affordable and not already owned; +2 rep, and the achievement for
 * owning all five.
 * @param {object} p Entry of PROPS.
 * Uses/changes: S.money, S.props, S.achv.land
 */
function buyProp(p) {
  if (S.props[p.id] || S.money < p.price) return;
  S.money -= p.price;
  S.props[p.id] = 1;
  setPropBays();
  sfxCash();
  toast(_t('You bought: {0}!', p.n), 'good');
  addRep(2);
  if (Object.keys(S.props).length >= 5 && !S.achv.land) {
    S.achv.land = 1;
    achieve('Terrateniente', 'You own every property for sale in Havana.');
  }
}
/**
 * Sleeps until 07:00: advances the clock, repairs the engine (me.brk), clears heat and
 * the police chase, and sets cop cars back to patrol.
 * Uses/changes: S.clock, me.brk, S.heat, cps, cars
 */
function restAt() {
  // Hours until 07:00, wrapped to 1..24 (at exactly 07:00 it sleeps a full day).
  // The clock runs 15 clock units per game hour, hence "* 15".
  const h = hourNow(),
    need = (((7 - h) % 24) + 24) % 24 || 24;
  S.clock += need * 15;
  me.brk = 0;
  S.heat = 0;
  cps.length = 0;
  cars.forEach(c => {
    if (c.kind === 'cop') {
      c.state = 'patrol';
      c.near = 0;
    }
  });
  toast(_t('You slept until 07:00. Engine checked, cops forgot you.'), 'good');
}
/**
 * Menu for one property. Not owned: offer to buy. Owned: collect the accumulated rent
 * (shared by all properties), sleep, or open the wardrobe.
 * @param {object} p Entry of PROPS.
 * Uses/changes: S.props, S.money, S.rentAcc
 */
function propMenu(p) {
  if (!S.props[p.id]) {
    showTalk(
      p.n,
      _t(
        '<i>{0}</i><br>Price: <b style="color:var(--yel)">${1}</b> · rent income ${2}/min · lets you host dinner dates{3}<br>Cash ${4}',
        p.desc,
        p.price,
        p.rent,
        p.tier >= 2 ? '' : _t(' (apartment or better)'),
        Math.floor(S.money)
      ),
      [
        {
          label: _t('Buy for ${0}', p.price),
          dis: S.money < p.price,
          fn: () => {
            buyProp(p);
            propMenu(p);
            return 'keep';
          }
        },
        {label: 'Not now', pink: 1}
      ]
    );
    return;
  }
  const rent = Math.floor(S.rentAcc);
  showTalk(_t('{0} (yours)', p.n), _t('Home sweet home. Rent collected so far (all properties): <b>${0}</b>.', rent), [
    {
      label: _t('Collect rent ${0}', rent),
      dis: rent < 1,
      fn: () => {
        S.money += rent;
        S.rentAcc -= rent;
        sfxCash();
        propMenu(p);
        return 'keep';
      }
    },
    {
      label: 'Sleep until 07:00 (repairs engine, clears heat)',
      fn: () => {
        restAt();
      }
    },
    {
      label: 'Wardrobe: change style',
      fn: () => {
        boutique();
        return 'keep';
      }
    },
    {label: 'Leave', pink: 1}
  ]);
}
/**
 * Realtor menu: buy any property from a list, or mark unowned ones as map waypoints.
 * Uses/changes: PROPS, S.props, S.money, waypoints via addWp
 */
function realtorMenu() {
  showTalk(
    _t('Yunior, agente inmobiliario'),
    '"Casas, cuartos, apartamentos… con papeles (más o menos). ¿Cuánto traes en el bolsillo?"<br>Cash <b style="color:var(--yel)">$' +
      Math.floor(S.money) +
      '</b>',
    PROPS.map(p => ({
      label: p.n + ' — ' + (S.props[p.id] ? _t('OWNED') : '$' + p.price),
      dis: !!S.props[p.id] || S.money < p.price,
      fn: () => {
        buyProp(p);
        realtorMenu();
        return 'keep';
      }
    })).concat([
      {
        label: 'Mark for-sale homes on my map',
        fn: () => {
          PROPS.forEach(p => {
            if (!S.props[p.id]) addWp(p.x, p.y, p.n);
          });
        }
      }
    ])
  );
}
/* mamacitas */
// Opening hours shown on venue signs and the map. Must match the sched hours in MAMAS.
const VOPEN = {cafe: '08–20h', beach: '10–19h', club: '20–05h', fiesta: '17–01h'};
/*
 * The love interests. Fields: pers/pers2 = preferred compliment/date answer style (full/half match);
 * dance = favourite dance style (DSTY); likes = gift keys she likes; bf/ex = jealous boyfriend or
 * ex who can cause a drama scene; tier = difficulty (needs charisma >= tier*2-2 for dates);
 * quest = type of romance mission; tourist = tips after a clean date; sched = [start hour, end hour,
 * venue key], hours above 24 mean after midnight; bio = three story lines unlocked by chatting.
 * Runtime fields set by romReset(): fl (compliment flood counter), dcd (drama cooldown, s),
 * story (bio lines told), qdone (quest finished).
 */
const MAMAS = [
  {
    id: 'yan',
    name: 'Yaneisy',
    nick: 'La Reina del Casino',
    col: '#ff6fa5',
    pers: 'poetic',
    pers2: 'funny',
    dance: 'casino',
    likes: ['flores', 'perfume'],
    bf: 'Maykel',
    tier: 3,
    quest: 'flowers',
    sched: [
      [8, 13, 'cafe'],
      [13, 18, 'beach'],
      [21, 29, 'club']
    ],
    bio: [
      '"Me crié en el Vedado. Mi abuela me enseñó el casino antes que a leer."',
      '"Maykel dice que es mi novio, pero yo no firmé nada. Ya veremos."',
      '"Sueño con bailar una rueda de casino en el Malecón con todo el barrio aplaudiendo."'
    ]
  },
  {
    id: 'day',
    name: 'Dayana',
    nick: 'La Reguetonera',
    col: '#ffb347',
    pers: 'direct',
    pers2: 'funny',
    dance: 'reggaeton',
    likes: ['ron', 'joya'],
    ex: 'Alexei',
    tier: 2,
    quest: 'serenade',
    sched: [
      [17, 21, 'fiesta'],
      [21, 29, 'club']
    ],
    bio: [
      '"Yo no me quedo en casa ni un sábado. La música me llama."',
      '"Alexei era mi ex… todavía cree que tiene derecho a opinar."',
      '"Algún día cantaré en el Malecón. Mientras, bailo."'
    ]
  },
  {
    id: 'lis',
    name: 'Lisandra',
    nick: 'La Intelectual',
    col: '#9b6bd0',
    pers: 'poetic',
    pers2: 'funny',
    dance: 'salsa',
    likes: ['casete', 'flores'],
    tier: 1,
    quest: 'serenade',
    sched: [[8, 18, 'cafe']],
    bio: [
      '"Leo poesía en el café. Nadie me entiende, y está bien."',
      '"Mi padre era trovador. Me dejó una guitarra sin cuerdas."',
      '"Me gustan los hombres que escuchan más de lo que hablan."'
    ]
  },
  {
    id: 'mir',
    name: 'Mirta',
    nick: 'La Doña Elegante',
    col: '#e8453c',
    pers: 'direct',
    pers2: 'poetic',
    dance: 'salsa',
    likes: ['joya', 'perfume'],
    tier: 4,
    quest: 'gift',
    sched: [
      [10, 16, 'beach'],
      [18, 22, 'fiesta']
    ],
    bio: [
      '"Viví en Madrid diez años. Volví porque el mar de allá no huele a casa."',
      '"He visto muchos hombres con prisa. Los que me interesan caminan despacio."',
      '"Quien quiera algo conmigo, que tenga estilo… y algo en el bolsillo."'
    ]
  },
  {
    id: 'yos',
    name: 'Yoselin',
    nick: 'La Rumbera',
    col: '#3aa0d8',
    pers: 'funny',
    pers2: 'direct',
    dance: 'salsa',
    likes: ['ron', 'casete'],
    tier: 1,
    quest: 'gift',
    sched: [[17, 24, 'fiesta']],
    bio: [
      '"Nací con un tambor en la mano. Mi mamá dice que lloré en clave."',
      '"Aquí nadie se aburre. Y el que se aburre, se va."',
      '"Un día monto mi propia orquesta. Con trompeta y todo."'
    ]
  },
  {
    id: 'cam',
    name: 'Camila',
    nick: 'La Turista Española',
    col: '#f4f0e0',
    pers: 'funny',
    pers2: 'poetic',
    dance: 'reggaeton',
    likes: ['flores', 'ron'],
    tier: 2,
    quest: 'flowers',
    tourist: 1,
    sched: [
      [11, 17, 'beach'],
      [17, 21, 'cafe']
    ],
    bio: [
      '"Vine por dos semanas. Llevo ya cuatro meses."',
      '"Mi novio me dejó por teléfono. Cuba me curó rápido."',
      '"No sé si me voy a ir. Si encuentro un motivo para quedarme…"'
    ]
  }
];

// Replacement name, nickname, ex/boyfriend and bio for each love interest, used when
// the player character is female (see applyGender).
const MALE_ALT = {
  yan: {
    name: 'Yunier',
    nick: 'El Rey del Casino',
    bf: 'Mayelín',
    bio: [
      '"Me crié en el Vedado. Mi abuela me enseñó el casino antes que a leer."',
      '"Mayelín dice que es mi novia, pero yo no firmé nada. Ya veremos."',
      '"Sueño con bailar una rueda de casino en el Malecón con todo el barrio aplaudiendo."'
    ]
  },
  day: {
    name: 'Dayron',
    nick: 'El Reguetonero',
    ex: 'Alexandra',
    bio: [
      '"Yo no me quedo en casa ni un sábado. La música me llama."',
      '"Alexandra era mi ex… todavía cree que tiene derecho a opinar."',
      '"Algún día cantaré en el Malecón. Mientras, bailo."'
    ]
  },
  lis: {
    name: 'Lisandro',
    nick: 'El Intelectual',
    bio: [
      '"Leo poesía en el café. Nadie me entiende, y está bien."',
      '"Mi madre era trovadora. Me dejó una guitarra sin cuerdas."',
      '"Me gustan las mujeres que escuchan más de lo que hablan."'
    ]
  },
  mir: {
    name: 'Mario',
    nick: 'El Don Elegante',
    bio: [
      '"Viví en Madrid diez años. Volví porque el mar de allá no huele a casa."',
      '"He visto muchas mujeres con prisa. Las que me interesan caminan despacio."',
      '"Quien quiera algo conmigo, que tenga estilo y paciencia."'
    ]
  },
  yos: {
    name: 'Yosvany',
    nick: 'El Rumbero',
    bio: [
      '"Nací con un tambor en la mano. Mi mamá dice que lloré en clave."',
      '"Aquí nadie se aburre. Y el que se aburre, se va."',
      '"Un día monto mi propia orquesta. Con trompeta y todo."'
    ]
  },
  cam: {
    name: 'Camilo',
    nick: 'El Turista Español',
    bio: [
      '"Vine por dos semanas. Llevo ya cuatro meses."',
      '"Mi novia me dejó por teléfono. Cuba me curó rápido."',
      '"No sé si me voy a ir. Si encuentro un motivo para quedarme…"'
    ]
  }
};
// Snapshot of the original MAMAS text fields, filled on first applyGender().
const MALE_ORIG = {};
/**
 * Rewrites name, nick, bf, ex and bio of every MAMAS entry for the current player gender.
 * Uses/changes: MAMAS, MALE_ORIG, FEM()
 */
function applyGender() {
  MAMAS.forEach(m => {
    if (!MALE_ORIG[m.id]) MALE_ORIG[m.id] = {name: m.name, nick: m.nick, bf: m.bf, ex: m.ex, bio: m.bio};
    const o = FEM() ? Object.assign({}, MALE_ORIG[m.id], MALE_ALT[m.id]) : MALE_ORIG[m.id];
    m.name = o.name;
    m.nick = o.nick;
    m.bf = o.bf;
    m.ex = o.ex;
    m.bio = o.bio;
  });
}
applyGender();
/**
 * Resets all romance, style, property and achievement state for a new game.
 * Uses/changes: S.rep, S.aff, S.inv, S.style, S.sown, S.props, S.rentAcc, S.date, S.achv, MAMAS runtime fields
 */
function romReset() {
  S.rep = 0;
  S.aff = {};
  S.inv = {};
  S.style = {shirt: 0, hair: 0, shades: 0, hat: 0, jewel: 0};
  S.sown = {};
  S.cleanDates = 0;
  S.dates = 0;
  S.props = {};
  setPropBays();
  S.apagonT = 0;
  if (S.carn) endCarnival();
  if (S.escort) endEscort();
  S.carnCd = undefined;
  S.apagonCd = undefined;
  S.heli = null;
  S.heliSees = false;
  S.heliCd = 0;
  S.rentAcc = 0;
  S.jails = 0;
  S.date = null;
  S.achv = {};
  S.hecklT = 30;
  MAMAS.forEach(m => {
    m.fl = 0;
    m.dcd = 0;
    m.story = 0;
    m.qdone = 0;
  });
}
// Exposed on window for 26-animals.js (new-game setup).
window.__romReset = romReset;
romReset();
/**
 * Venue key where a love interest is right now, from her schedule and the game hour.
 * @param {object} m Entry of MAMAS.
 * @returns {string|null} 'cafe'|'beach'|'club'|'fiesta', or null if she is away.
 */
function venueOf(m) {
  const h = hourNow(),
    // Hours 0..4 are treated as 24..28 so schedules like [21, 29] run past midnight.
    hh = h < 5 ? h + 24 : h;
  for (const s of m.sched) if (hh >= s[0] && hh < s[1]) return s[2];
  return null;
}
/**
 * World position of a love interest: her venue's spot plus a small offset that depends
 * on her index so they do not overlap.
 * @param {object} m Entry of MAMAS.
 * @returns {{x:number, y:number, v:string}|null} Pixels and venue key; null if she is away.
 * Uses: VEN
 */
function mamaPos(m) {
  const v = venueOf(m);
  if (!v || !VEN[v]) return null;
  const o = [
    [-16, 2],
    [0, 8],
    [16, 2],
    [-8, -10],
    [8, -10],
    [0, -14]
  ][MAMAS.indexOf(m) % 6];
  return {x: VEN[v].x + o[0], y: VEN[v].y + o[1], v};
}
/**
 * Interaction targets for all love interests currently at a venue.
 * @returns {Array<{x:number,y:number,r:number,label:string,mama:object}>}
 */
function mamaList() {
  const a = [];
  for (const m of MAMAS) {
    const p = mamaPos(m);
    if (p) a.push({x: p.x, y: p.y, r: 46, label: '♥ ' + m.name + ' — ' + m.nick, mama: m});
  }
  return a;
}
// Registers the realtor, tailor and florist as on-foot NPCs at random spots.
[
  ['realtor', 'Yunior (inmobiliaria)', '#334'],
  ['tailor', 'Sastre Lázaro (moda)', '#ffd166'],
  ['florist', 'Floristería y regalos', '#7bd88f']
].forEach(([t, n, c]) => {
  const p = takeSpot(260);
  NPCS.push({type: t, name: n, x: p.x, y: p.y, col: c});
});
/**
 * Menu button that returns to a love interest's main menu.
 * @param {object} m Entry of MAMAS.
 * @returns {object} Button descriptor for showTalk.
 */
const BACK = m => ({
  label: 'Back',
  pink: 1,
  fn: () => {
    mamaMenu({mama: m});
    return 'keep';
  }
});
/**
 * Main menu for talking to a love interest: shows her mood text and affection, and
 * leads to compliment, dance, gift, chat and date menus.
 * @param {{mama: object}} r Interaction target (as from mamaList).
 * Uses: S.aff, charisma(), ownTier(), repTitle()
 */
function mamaMenu(r) {
  const m = r.mama,
    a = Math.floor(S.aff[m.id] || 0),
    ch = charisma();
  // Heckle line shows when her tier is well above the player's charisma and affection is low.
  const heck =
    m.tier * 2 - 2 > ch + ownTier() * 2 && a < 30
      ? '<div style="color:#ffd166;font-size:12px;margin-bottom:6px"><i>A guy yells from the corner: «¡Asere, esa jevita está fuera de tu liga!»</i></div>'
      : '';
  // Mood text by affection band: <15, <40, <70, otherwise.
  const mood =
    a < 15
      ? '"¿Y tú quién eres?" She barely looks up.'
      : a < 40
        ? '"Ah, eres el del almendrón. Qué simpático."'
        : a < 70
          ? '"Mira quién llegó… ya te echaba de menos."'
          : '"Mi rey… ¿qué vamos a hacer hoy?" She lights up.';
  showTalk(
    m.name + ' — ' + m.nick,
    heck +
      mood +
      _t(
        '<br><br>Affection ♥ <b>{0}/100</b> {1}{2}<br><small>Your charisma {3} · {4}</small>',
        a,
        bar(a, '#ff6fa5'),
        m.bf ? _t(' <small>· has a jealous boyfriend</small>') : m.ex ? _t(' <small>· an ex is lurking</small>') : '',
        ch,
        repTitle()
      ),
    [
      {
        label: 'Compliment',
        fn: () => {
          complimentMenu(m);
          return 'keep';
        }
      },
      {
        label: 'Dance',
        fn: () => {
          danceMenu(m);
          return 'keep';
        }
      },
      {
        label: 'Give a gift',
        fn: () => {
          giftMenu(m);
          return 'keep';
        }
      },
      {
        label: 'Chat',
        fn: () => {
          chat(m);
          return 'keep';
        }
      },
      {
        label: 'Ask on a date',
        fn: () => {
          dateMenu(m);
          return 'keep';
        }
      },
      {label: 'Leave', pink: 1}
    ]
  );
}
// ---- compliments ----
// Compliment styles: key -> [label, line]. Keys match MAMAS pers/pers2.
const COMP = {
  poetic: ['Poetic', '"Tus ojos son el Malecón al atardecer, y yo sin paraguas."'],
  funny: ['Funny', '"Si fueras un almendrón, te compraba aunque no tuvieras motor."'],
  direct: ['Direct', '"Estás tremenda, mi reina. Te invito a lo que tú quieras."']
};
/**
 * Lets the player pick a compliment style for a love interest.
 * @param {object} m Entry of MAMAS.
 */
function complimentMenu(m) {
  showTalk(
    _t('Compliment {0}', m.name),
    _t('Which approach? <small>(she likes a certain style…)</small>'),
    Object.keys(COMP)
      .map(k => ({
        label: COMP[k][0] + '<br><small>' + COMP[k][1] + '</small>',
        fn: () => {
          doCompliment(m, k);
          return 'keep';
        }
      }))
      .concat([BACK(m)])
  );
}
/**
 * Resolves a compliment. Success chance rises with style match, charisma and affection;
 * saying more than 4 compliments in a short time annoys her (m.fl decays in updateRomance).
 * A successful compliment can trigger a drama scene.
 * @param {object} m Entry of MAMAS.
 * @param {string} k Compliment style key of COMP.
 * Uses/changes: S.aff, m.fl, addRep
 */
function doCompliment(m, k) {
  const ch = charisma() + ownTier();
  m.fl = (m.fl || 0) + 1;
  let res, d;
  if (m.fl > 4) {
    d = -6;
    res = '"Ay, ya, ya… no seas pesado." She walks off for a moment. (-6)';
  } else {
    // match: 1 = her main style, 0.5 = second style, 0 = other. p = success probability.
    const match = k === m.pers ? 1 : k === m.pers2 ? 0.5 : 0,
      p = 0.25 + match * 0.35 + ch * 0.03 + (S.aff[m.id] || 0) * 0.002;
    if (m.tier >= 4 && k === 'direct' && ch < 4) {
      d = -5;
      res = '"Eso se lo dices a todas, ¿no?" Too direct for a lady of her class. (-5)';
    } else if (Math.random() < p) {
      d = match === 1 ? 16 : match ? 11 : 7;
      res = _t(
        'She laughs and tucks her hair back. "{0}" (+{1})',
        pick(['Qué cosas dices…', 'Tú sí que sabes.', 'Me estás sonrojando.']),
        d
      );
      addRep(1);
    } else {
      d = -4;
      res = 'She rolls her eyes. "Ay, por favor." (-4)';
    }
  }
  S.aff[m.id] = clamp((S.aff[m.id] || 0) + d, 0, 100);
  const dr = d > 0 && dramaChance(m);
  showTalk(m.name, res, [
    {
      label: 'Continue',
      fn: () => {
        if (dr) drama(m, () => mamaMenu({mama: m}));
        else mamaMenu({mama: m});
        return 'keep';
      }
    }
  ]);
}
// ---- drama scenes ----
/**
 * Whether a jealous boyfriend or ex shows up: she must have one, affection above 25,
 * no recent drama (cooldown) and a 30% roll.
 * @param {object} m Entry of MAMAS.
 * @returns {boolean}
 */
function dramaChance(m) {
  return (m.bf || m.ex) && (S.aff[m.id] || 0) > 25 && !(m.dcd > 0) && Math.random() < 0.3;
}
/**
 * Drama scene with her boyfriend or ex. Four choices (talk, pay, dance-off, run) change
 * money, reputation and sometimes affection, then call cb. Starts a 90 s cooldown (m.dcd).
 * @param {object} m Entry of MAMAS.
 * @param {function(boolean=):void} cb Called after the scene; argument is true if the player handled it well.
 * Uses/changes: S.money, S.aff, damage(), startDance
 */
function drama(m, cb) {
  const who = m.bf ? {n: m.bf, k: 'bf'} : m.ex ? {n: m.ex, k: 'ex'} : null;
  if (!who) {
    cb(true);
    return;
  }
  m.dcd = 90;
  const ch = charisma();
  const end = (t, ok) => {
    showTalk(_t('¡DRAMA!'), t, [
      {
        label: 'Continue',
        fn: () => {
          cb(ok);
          return 'keep';
        }
      }
    ]);
  };
  showTalk(
    _t('¡DRAMA!'),
    who.k === 'bf'
      ? '<b>' +
          who.n +
          '</b>, ' +
          _t("{0}'s boyfriend, storms over with clenched fists: ", m.name) +
          _t('<i>"¿Qué haces con MI jevita, asere?"</i>')
      : '<b>' +
          who.n +
          '</b>, ' +
          _t("{0}'s ex, arrives with wilted flowers and telenovela eyes: ", m.name) +
          '<i>"Mi vida, tenemos que hablar…"</i>',
    [
      {
        label: 'Stay calm and talk it out',
        fn: () => {
          if (Math.random() < 0.35 + ch * 0.04) {
            addRep(2);
            end('You buy him a cafecito and a handshake. He backs off, grumbling. (+2 rep)', true);
          } else {
            S.money = Math.max(0, S.money - 20);
            addRep(-2);
            end('He shoves you and swipes $20 "for the trouble". (-$20, -2 rep)', false);
          }
          return 'keep';
        }
      },
      {
        label: 'Pay him off ($50)',
        dis: S.money < 50,
        fn: () => {
          S.money -= 50;
          sfxCash();
          end('"Esto no se lo cuentes a nadie." He vanishes. (-$50)', true);
          return 'keep';
        }
      },
      {
        label: 'Dance-off!',
        fn: () => {
          startDance(m, 'reggaeton', {
            cb: sc => {
              if (sc >= 0.55) {
                addRep(6);
                end(_t('The crowd roars. {0} bows out. (+6 rep)', who.n), true);
              } else {
                S.money = Math.max(0, S.money - 30);
                addRep(-3);
                end('You lose the dance-off. Humiliating. (-$30, -3 rep)', false);
              }
            }
          });
        }
      },
      {
        label: 'Run for it!',
        pink: 1,
        fn: () => {
          damage(25, 1);
          addRep(-3);
          S.aff[m.id] = clamp((S.aff[m.id] || 0) - 8, 0, 100);
          end('You flee, but he kicks your bumper on the way out. She is mad. (-8 affection)', false);
          return 'keep';
        }
      }
    ]
  );
}
/**
 * Gift menu: spend one inventory item; liked items give +26 affection, others +9.
 * @param {object} m Entry of MAMAS.
 * Uses/changes: S.inv, S.aff, addRep
 */
function giftMenu(m) {
  const items = Object.keys(GIFTS).filter(k => S.inv[k] > 0);
  showTalk(
    _t('Gift for {0}', m.name),
    items.length
      ? _t('What will you give her? She likes: {0}.', m.likes.map(k => _t(GIFTS[k][0])).join(', '))
      : _t('You have nothing to give. The florist (R on the map) sells gifts.'),
    items
      .map(k => ({
        label: _t(GIFTS[k][0]) + ' ×' + S.inv[k],
        fn: () => {
          S.inv[k]--;
          const like = m.likes.includes(k),
            d = like ? 26 : 9;
          S.aff[m.id] = clamp((S.aff[m.id] || 0) + d, 0, 100);
          addRep(like ? 3 : 1);
          sfxBoard();
          showTalk(
            m.name,
            _t(
              '{0} (+{1})',
              like
                ? _t('Her eyes shine. "¡Qué lindo, justo lo que quería!"')
                : _t('"Ay, gracias… qué detalle." A polite smile.'),
              d
            ),
            [
              {
                label: 'Continue',
                fn: () => {
                  mamaMenu({mama: m});
                  return 'keep';
                }
              }
            ]
          );
          return 'keep';
        }
      }))
      .concat([BACK(m)])
  );
}
/**
 * Chat: tells the next bio line if affection is at least 12 per line already told (+4 affection),
 * otherwise asks for more affection. After three lines it gives small talk. Once story >= 1
 * and no mission is running, offers her romance mission.
 * @param {object} m Entry of MAMAS.
 * Uses/changes: m.story, S.aff, S.mission
 */
function chat(m) {
  const s = m.story || 0,
    a = S.aff[m.id] || 0;
  let t;
  if (s < 3 && a >= s * 12) {
    t = m.bio[s];
    m.story = s + 1;
    S.aff[m.id] = clamp(a + 4, 0, 100);
    t += '<br><small>(+4: she opens up)</small>';
  } else if (s < 3) t = '"Todavía no te conozco tanto como para contarte eso…" <small>(raise affection first)</small>';
  else
    t = pick([
      '"¿Sabías que el hielo cuesta más que el ron en este barrio?"',
      '"Dicen que llueve el jueves. Dicen muchas cosas."',
      '"Me gusta cómo hablas. Sigue."'
    ]);
  const b = [
    {
      label: 'Continue',
      fn: () => {
        mamaMenu({mama: m});
        return 'keep';
      }
    }
  ];
  if ((m.story || 0) >= 1 && !S.mission && !m.qdone)
    b.unshift({
      label: 'Ask what she would like',
      fn: () => {
        const q = {
          flowers:
            '"Unas rosas me alegrarían el día. La floristería las vende… pero tráemelas antes de que me vaya de aquí."',
          serenade:
            '"Quiero un casete con un bolero. Los vendedores de casetes… uno de ellos siempre tiene el casete enredado."',
          gift: '"Es mi cumpleaños y nadie se acordó. Un detalle de la joyería me haría feliz."'
        }[m.quest];
        showTalk(m.name, _t('{0}<br><small>(Romance mission, about 3 minutes)</small>', q), [
          {
            label: 'Accept',
            fn: () => {
              startRomMission(m);
            }
          },
          BACK(m)
        ]);
        return 'keep';
      }
    });
  showTalk(m.name, t, b);
}
// ---- dance minigame ----
// Dance styles: name and tempo in beats per minute.
const DSTY = {
  salsa: {n: 'Salsa', bpm: 96},
  reggaeton: {n: 'Reguetón', bpm: 92},
  casino: {n: 'Casino (rueda)', bpm: 88}
};
/**
 * Lets the player choose a dance style; her favourite is marked with a star.
 * @param {object} m Entry of MAMAS.
 */
function danceMenu(m) {
  showTalk(
    _t('Dance with {0}', m.name),
    _t('She loves <b>{0}</b> ★. Hit ←↓↑→ (or WASD) when the arrows reach the line.', DSTY[m.dance].n),
    Object.keys(DSTY)
      .map(k => ({
        label: DSTY[k].n + (k === m.dance ? ' ★' : ''),
        fn: () => {
          startDance(m, k, {});
          return 'keep';
        }
      }))
      .concat([BACK(m)])
  );
}
// Current dance state, or null when not dancing. Set by startDance, cleared by finishDance.
let D = null;
// DKEYS: key code -> lane (0 left, 1 down, 2 up, 3 right). DCOL: lane arrow colours.
const DKEYS = {ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3},
  DCOL = ['#ff4fd8', '#33e0ff', '#7bd88f', '#ffd166'];
/**
 * Builds the note chart for a dance style and switches the game to dance mode.
 * Each note is {t: seconds from start, l: lane 0..3}. Notes are shifted 2.4 s so there is a lead-in.
 * @param {object} m Entry of MAMAS.
 * @param {string} sty Key of DSTY.
 * @param {{cb?: function(number, object):void}} opt If cb is given it gets the score instead of danceResult.
 * Uses/changes: D, S.mode, #talk and #dance elements
 */
function startDance(m, sty, opt) {
  const beat = 60 / DSTY[sty].bpm,
    N = [];
  // salsa: one note per beat for 30 beats, skipping every 4th beat (b % 4 === 3).
  // reggaeton: 5 bars of the pattern below (beat offsets within a bar, in beats), lanes alternate
  // between middle lanes and outer lanes. casino: one note per beat, new random lane every 2 beats.
  if (sty === 'salsa') {
    for (let b = 0; b < 30; b++) {
      if (b % 4 === 3) continue;
      N.push({t: b * beat, l: ri(0, 3)});
    }
  } else if (sty === 'reggaeton') {
    const pat = [0, 0.75, 1, 1.75, 2, 2.75, 3, 3.5];
    for (let bar = 0; bar < 5; bar++)
      pat.forEach((p, k) => N.push({t: (bar * 4 + p) * beat, l: k % 2 ? ri(0, 1) * 3 : ri(1, 2)}));
  } else {
    let l = ri(0, 3);
    for (let b = 0; b < 28; b++) {
      if (b % 2 === 0) l = ri(0, 3);
      N.push({t: b * beat, l});
    }
  }
  N.forEach(n => {
    n.t += 2.4;
    n.hit = 0;
  });
  D = {
    m,
    sty,
    opt: opt || {},
    t: 0,
    N,
    beat,
    per: 0,
    good: 0,
    miss: 0,
    combo: 0,
    best: 0,
    fb: '',
    fc: '#fff',
    fbT: 0,
    end: N[N.length - 1].t + 1.4,
    lastB: -1,
    press: [0, 0, 0, 0]
  };
  $('talk').classList.add('hidden');
  $('dance').classList.remove('hidden');
  S.mode = 'dance';
}
/**
 * Key handler for dance mode. Esc ends the dance. A lane key hits the closest unhit note in
 * that lane if within the timing window: PERFECT under 0.07 s, GOOD otherwise; else MISS.
 * @param {KeyboardEvent} e
 * Uses/changes: D (counters, combo, feedback)
 */
function danceKey(e) {
  if (!D) return;
  if (e.code === 'Escape') {
    finishDance();
    return;
  }
  const l = DKEYS[e.code];
  if (l === undefined) return;
  if (e.preventDefault) e.preventDefault();
  // Hit window in seconds either side of the note: wider (0.22) for her favourite style, else 0.17.
  const win = D.sty === D.m.dance ? 0.22 : 0.17;
  let best = null,
    bd = 9;
  for (const n of D.N) {
    if (n.hit || n.l !== l) continue;
    const d = Math.abs(n.t - D.t);
    if (d < bd) {
      bd = d;
      best = n;
    }
  }
  D.press[l] = 0.15;
  if (best && bd < win) {
    best.hit = 1;
    if (bd < 0.07) {
      D.per++;
      D.fb = 'PERFECT!';
      D.fc = '#ffd166';
    } else {
      D.good++;
      D.fb = 'GOOD';
      D.fc = '#7bd88f';
    }
    D.combo++;
    D.best = Math.max(D.best, D.combo);
  } else {
    D.fb = 'MISS';
    D.fc = '#ff4d6d';
    D.combo = 0;
    D.miss++;
  }
  D.fbT = 0.5;
}
/**
 * Per-frame dance update: advances time, marks notes missed once they are past the hit
 * window, plays a beat click (stronger on every 4th beat), redraws and ends after the last note.
 * @param {number} dt Seconds since last frame.
 * Uses/changes: D, audio (AU) via tone()
 */
function danceStep(dt) {
  if (!D) return;
  D.t += dt;
  D.fbT -= dt;
  for (let i = 0; i < 4; i++) if (D.press[i] > 0) D.press[i] -= dt;
  const win = D.sty === D.m.dance ? 0.22 : 0.17;
  for (const n of D.N)
    if (!n.hit && n.t < D.t - win) {
      n.hit = -1;
      D.miss++;
      D.combo = 0;
      D.fb = 'MISS';
      D.fc = '#ff4d6d';
      D.fbT = 0.5;
    }
  const bi = Math.floor(D.t / D.beat);
  if (D.t > 0 && bi !== D.lastB) {
    D.lastB = bi;
    if (A()) {
      const t = AU.ctx.currentTime;
      tone(bi % 4 === 0 ? 90 : 70, t, 0.14, 'sine', 0.3, null, AU.master);
      if (bi % 2) tone(1400, t, 0.04, 'square', 0.04, 3000, AU.master);
    }
  }
  drawDance();
  if (D && D.t > D.end) finishDance();
}
// Exposed on window for the main loop (36-main.js) and key handler (34-input.js).
window.__danceStep = danceStep;
window.__danceKey = danceKey;
/**
 * Draws one arrow shape on the dance canvas, rotated for the lane.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x Centre x in canvas pixels.
 * @param {number} y Centre y in canvas pixels.
 * @param {number} l Lane 0..3 (left, down, up, right).
 * @param {string} col Fill colour (stroke colour when outline).
 * @param {number} sc Scale factor.
 * @param {boolean} outline True for the empty target arrow.
 */
function arrow(c, x, y, l, col, sc, outline) {
  c.save();
  c.translate(x, y);
  c.rotate([-Math.PI / 2, Math.PI, 0, Math.PI / 2][l]);
  c.scale(sc, sc);
  c.beginPath();
  c.moveTo(0, -18);
  c.lineTo(18, 2);
  c.lineTo(7, 2);
  c.lineTo(7, 16);
  c.lineTo(-7, 16);
  c.lineTo(-7, 2);
  c.lineTo(-18, 2);
  c.closePath();
  if (outline) {
    c.strokeStyle = col;
    c.lineWidth = 3;
    c.stroke();
  } else {
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = '#000';
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
}
/**
 * Draws the dance screen (480x270 canvas): background, dancers, target arrows, falling
 * notes (150 px per second toward the line at y=208), feedback text and progress bar.
 * Uses: D
 */
function drawDance() {
  const c = $('dcv').getContext('2d'),
    W = 480,
    H = 270,
    pulse = D.t > 0 ? 1 - ((D.t / D.beat) % 1) : 1;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a0a2a');
  g.addColorStop(1, '#3a1040');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = 'hsla(' + ((i * 45 + D.t * 40) % 360) + ',90%,60%,' + (0.07 + 0.07 * pulse) + ')';
    c.beginPath();
    c.arc(40 + i * 58, 20 + Math.sin(D.t * 2 + i) * 8, 22, 0, 7);
    c.fill();
  }
  const bob = Math.round(Math.sin(((D.t * Math.PI) / D.beat) * 2) * 3),
    dancer = (x, col, hair) => {
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.fillRect(x - 14, 228, 28, 5);
      c.fillStyle = col;
      c.fillRect(x - 10, 176 + bob, 20, 40);
      c.fillStyle = '#d9a066';
      c.fillRect(x - 7, 150 + bob, 14, 16);
      c.fillStyle = hair;
      c.fillRect(x - 8, 146 + bob, 16, 8);
      c.fillStyle = '#222';
      c.fillRect(x - 9, 216 + bob, 7, 12);
      c.fillRect(x + 2, 216 + bob, 7, 12);
    };
  dancer(52, '#b9573c', '#1b1010');
  dancer(428, D.m.col, '#2a1010');
  const xs = [150, 210, 270, 330],
    hy = 208;
  for (let i = 0; i < 4; i++) {
    c.fillStyle = 'rgba(255,255,255,.06)';
    c.fillRect(xs[i] - 26, 0, 52, H);
    arrow(c, xs[i], hy, i, 'rgba(255,255,255,.3)', 1 + (D.press[i] > 0 ? 0.25 : 0), true);
  }
  for (const n of D.N) {
    if (n.hit > 0) continue;
    const y = hy - (n.t - D.t) * 150;
    if (y < -20 || y > H + 20) continue;
    arrow(c, xs[n.l], y, n.l, n.hit < 0 ? '#555' : DCOL[n.l], 1, false);
  }
  c.textAlign = 'center';
  c.font = '500 14px ' + UIF;
  c.fillStyle = '#ffd166';
  c.fillText(
    _t('{0} with {1}{2}', _t(DSTY[D.sty].n), D.m.name, D.sty === D.m.dance ? _t('  ★ her favourite') : ''),
    240,
    20
  );
  if (D.t < 1.8) {
    c.font = '500 22px ' + UIF;
    c.fillStyle = '#fff';
    c.fillText(D.t < 0.9 ? '¡Prepárate!' : '¡Al ritmo!', 240, 110);
  }
  if (D.fbT > 0) {
    c.font = '500 20px ' + UIF;
    c.fillStyle = D.fc;
    c.fillText(D.fb, 240, 150);
  }
  c.font = '500 11px ' + UIF;
  c.fillStyle = '#fff';
  c.textAlign = 'left';
  c.fillText(_t('Combo {0}   Perfect {1}  Good {2}  Miss {3}', D.combo, D.per, D.good, D.miss), 12, 262);
  c.textAlign = 'right';
  c.fillText('Esc: stop', 468, 262);
  c.fillStyle = '#1a0f1c';
  c.fillRect(150, 30, 180, 6);
  c.fillStyle = '#ff4fd8';
  c.fillRect(150, 30, 180 * clamp(D.t / D.end, 0, 1), 6);
}
/**
 * Ends the dance and returns to play mode. Score = (perfect + 0.6 * good) / total notes.
 * The result handler runs after 40 ms: opt.cb if given, otherwise danceResult.
 * Uses/changes: D, S.mode
 */
function finishDance() {
  const d = D;
  if (!d) return;
  D = null;
  $('dance').classList.add('hidden');
  S.mode = 'play';
  const sc = (d.per + d.good * 0.6) / d.N.length;
  setTimeout(() => {
    if (d.opt.cb) d.opt.cb(sc, d);
    else danceResult(d.m, d.sty, sc, d);
  }, 40);
}
/**
 * Applies the dance outcome by score band (0.75, 0.5, 0.25): affection and reputation change,
 * with a bonus for her favourite style; shows the result.
 * @param {object} m Entry of MAMAS.
 * @param {string} sty Dance style key.
 * @param {number} sc Score 0..1.
 * @param {object} d Final dance state (per, best used for display).
 * Uses/changes: S.aff, addRep
 */
function danceResult(m, sty, sc, d) {
  const pref = sty === m.dance;
  let da, rp, t;
  if (sc >= 0.75) {
    da = 18 + (pref ? 8 : 0);
    rp = 4;
    t = _t('¡Brillante! The floor clears for you. {0} is breathless.', m.name);
  } else if (sc >= 0.5) {
    da = 10 + (pref ? 4 : 0);
    rp = 2;
    t = 'Nice moves! She laughs and keeps up.';
  } else if (sc >= 0.25) {
    da = 4;
    rp = 0;
    t = 'Passable. You step on her toes twice.';
  } else {
    da = -5;
    rp = -1;
    t = 'Disaster. Half the dance floor is laughing.';
  }
  S.aff[m.id] = clamp((S.aff[m.id] || 0) + da, 0, 100);
  addRep(rp);
  showTalk(
    _t('Dance result'),
    _t(
      '<b>{0}</b>: {1}% · perfect {2} · best combo {3}<br>{4} ({5}{6} affection)',
      DSTY[sty].n,
      Math.round(sc * 100),
      d.per,
      d.best,
      t,
      da >= 0 ? '+' : '',
      da
    ),
    [
      {
        label: 'Continue',
        fn: () => {
          mamaMenu({mama: m});
          return 'keep';
        }
      }
    ]
  );
}
/* dates */
// Date types: key -> [menu label with price, cost in $].
const DTYPE = {
  cafe: ['Café date ($15)', 15],
  beach: ['Beach picnic ($25)', 25],
  club: ['Night at the club ($40)', 40],
  home: ['Dinner at your home ($30)', 30],
  ride: ['Sunset ride in your almendrón (free)', 0]
};
/**
 * Date menu. Needs affection of at least 30 and charisma + 2 x home tier of at least
 * tier*2-2. Home dates need an apartment or better; the ride needs an empty car.
 * @param {object} m Entry of MAMAS.
 * Uses: S.aff, charisma(), ownTier(), me.pax, S.money
 */
function dateMenu(m) {
  const a = S.aff[m.id] || 0,
    ch = charisma() + ownTier() * 2,
    need = m.tier * 2 - 2;
  if (a < 30) {
    showTalk(m.name, _t('"¿Una cita? Apenas nos conocemos…" <small>(needs affection 30+)</small>'), [BACK(m)]);
    return;
  }
  if (ch < need) {
    showTalk(
      m.name,
      _t(
        '"Eres simpático, pero… no sé. Necesitas más estilo." <small>(needs charisma + 2×home tier ≥ {0}; you have {1}. Visit the boutique or buy a home.)</small>',
        need,
        ch
      ),
      [BACK(m)]
    );
    return;
  }
  showTalk(
    _t('Date with {0}', m.name),
    _t('Where to?'),
    Object.keys(DTYPE)
      .map(k => ({
        label: DTYPE[k][0],
        dis: S.money < DTYPE[k][1] || (k === 'home' && ownTier() < 2) || (k === 'ride' && me.pax.length > 0),
        fn: () => {
          if (k === 'ride') startRide(m);
          else runDate(m, k, 0, 0, true, false);
          return 'keep';
        }
      }))
      .concat([BACK(m)])
  );
}
// Answer lines for dates, one set per round (3 rounds), keyed by style (poetic/funny/direct).
const DOPT = [
  {
    poetic: '"Eres la canción que no me sé, pero quiero cantar."',
    funny: '"Prometo no hablar de motores… más de diez minutos."',
    direct: '"Me gustas, y no sé disimular."'
  },
  {
    poetic: '"Hay noches que se quedan a vivir en la memoria."',
    funny: '"Con una mano manejo, con la otra sujeto el paraguas."',
    direct: '"Quédate un rato más. Aquí. Conmigo."'
  },
  {
    poetic: '"Si pudiera, detenía el reloj del Capitolio."',
    funny: '"Te regalo mi última lata de gasolina. Eso es amor."',
    direct: '"¿Te puedo besar?"'
  }
];
// Narration shown each round, per date type (3 lines each).
const DQ = {
  cafe: [
    'Two cafés arrive. She stirs hers and asks what you dream about.',
    'The bill is bigger than expected. She watches your face.',
    'The coffee is gone. She waits for your move.'
  ],
  beach: [
    'Sunset on the sand. She asks if you ever stop working.',
    'A wave soaks the picnic blanket. She bursts out laughing and looks at you.',
    'The stars come out. Silence. She leans closer.'
  ],
  club: [
    'Music thumping. She shouts over it: "What do you do for fun?"',
    'The DJ switches to a slow bolero. She raises an eyebrow.',
    'Last song. She asks if you will walk her home.'
  ],
  home: [
    'She admires your place. "Not bad for a mechanic," she says.',
    'You serve dinner. The ceiling fan squeaks like a violin.',
    'Candles low. She asks about your plans.'
  ],
  ride: [
    'The sea sparkles beyond the car. She looks at you.',
    'The radio plays an old bolero. She hums along.',
    'You park by the sea wall. Waves crash.'
  ]
};
/**
 * Runs one round of a date; after round 3 calls endDate. Round 0 charges the cost; in round 1 a
 * drama scene may interrupt (70% at the club, 45% otherwise), which can spoil "clean". Each answer
 * scores 1 (main style), 0.6 (second) or 0, plus 0.3 with a charisma-based chance.
 * @param {object} m Entry of MAMAS.
 * @param {string} type Key of DTYPE.
 * @param {number} round 0..3
 * @param {number} score Accumulated score.
 * @param {boolean} clean False once a drama scene went badly.
 * @param {boolean} noDrama True to skip the cost charge and drama check (continuations).
 */
function runDate(m, type, round, score, clean, noDrama) {
  if (round === 3) {
    endDate(m, type, score, clean);
    return;
  }
  if (round === 0 && !noDrama) {
    S.money -= DTYPE[type][1];
    if (DTYPE[type][1]) sfxCash();
  }
  if (round === 1 && !noDrama && (m.bf || m.ex) && !(m.dcd > 0) && Math.random() < (type === 'club' ? 0.7 : 0.45)) {
    drama(m, ok => runDate(m, type, 1, score, clean && ok, true));
    return;
  }
  const o = DOPT[round];
  showTalk(
    m.name + ' — ' + DTYPE[type][0].split(' (')[0],
    _t('<i>{0}</i><br><small>Round {1}/3</small>', DQ[type][round], round + 1),
    Object.keys(o).map(k => ({
      label: o[k],
      fn: () => {
        const match = k === m.pers ? 1 : k === m.pers2 ? 0.6 : 0,
          sc = match + (Math.random() < charisma() * 0.03 ? 0.3 : 0),
          reply =
            match === 1
              ? 'She smiles: that was exactly right.'
              : match
                ? 'She grins. "Not bad."'
                : 'She looks away politely. Awkward.';
        showTalk(m.name, reply, [
          {
            label: 'Next',
            fn: () => {
              runDate(m, type, round + 1, score + sc, clean, true);
              return 'keep';
            }
          }
        ]);
        return 'keep';
      }
    }))
  );
}
/**
 * Finishes a date by total score: >= 2 great, >= 1.2 good, else bad. Changes affection and
 * reputation, counts the date, counts clean dates (10 clean dates give an achievement),
 * and tourists tip $25.
 * @param {object} m Entry of MAMAS.
 * @param {string} type Date type key.
 * @param {number} score Total score over 3 rounds.
 * @param {boolean} clean No trouble during the date.
 * Uses/changes: S.aff, S.dates, S.cleanDates, S.money, S.achv.don
 */
function endDate(m, type, score, clean) {
  const g = score >= 2 ? 2 : score >= 1.2 ? 1 : 0;
  let txt, d, rp;
  if (g === 2) {
    d = 24;
    rp = 6;
    txt = 'A perfect night. She kisses your cheek, then, surprise, your lips. "Llámame mañana."';
  } else if (g === 1) {
    d = 10;
    rp = 2;
    txt = 'A nice evening. She smiles at the door. "Lo pasé bien."';
  } else {
    d = -10;
    rp = -2;
    txt = '"Mejor seguimos siendo amigos…" The night ends politely, painfully.';
  }
  S.aff[m.id] = clamp((S.aff[m.id] || 0) + d, 0, 100);
  addRep(rp);
  S.dates = (S.dates || 0) + 1;
  if (g >= 1 && clean) {
    S.cleanDates++;
    if (m.tourist) {
      S.money += 25;
      txt += ' She tips you $25.';
    }
  }
  const extra =
    g >= 1 && clean
      ? _t('<br><b>Clean date {0}/10</b>', S.cleanDates)
      : g >= 1
        ? '<br><small>There was trouble during the date, so it does not count as clean.</small>'
        : '';
  showTalk(_t('Date result'), _t('{0}{1}<br>Affection {2}{3} · {4}', txt, extra, d >= 0 ? '+' : '', d, repTitle()), [
    {label: 'Dale'}
  ]);
  if (S.cleanDates >= 10 && !S.achv.don) {
    S.achv.don = 1;
    achieve('Don Juan de La Habana', '10 clean dates without trouble!');
  }
}
/**
 * Starts the "sunset ride": puts her in the car as a passenger with a date flag, picks a
 * far destination stop (over 700 px away if possible) and starts the mood meter at 100.
 * @param {object} m Entry of MAMAS.
 * Uses/changes: me.pax, S.date, paradas
 */
function startRide(m) {
  if (me.pax.length) {
    toast(_t('Empty your car first.'), 'warn');
    return;
  }
  closeTalk();
  let best = null;
  paradas.forEach(p => {
    if (p.lm && Math.hypot(p.x - me.x, p.y - me.y) > 700 && (!best || Math.random() < 0.35)) best = p;
  });
  best = best || pick(paradas);
  me.pax.push({date: true, m, dest: best, fare: 0, est: 120, t: 0, col: m.col, bail: 7});
  S.date = {m, mood: 100};
  toast(_t('♥ {0} is in your car. Drive smoothly to {1}!', m.name, best.name), 'good');
}
/**
 * Text for the mission HUD panel during a ride date.
 * @returns {{title:string, lines:string[]}}
 * Uses: S.date, me.pax
 */
function dateLines() {
  const d = S.date,
    p = me.pax.find(x => x.date);
  return {
    title: _t('Date: {0}', d.m.name),
    lines: [
      'Mood ♥ ' + Math.floor(d.mood) + '% ' + bar(d.mood, '#ff6fa5'),
      _t('Take her to <b>{0}</b>', p ? p.dest.name : '?'),
      'Smooth driving, no crashes. Radio helps.'
    ]
  };
}
/**
 * Ends a ride date early: -12 affection, -2 reputation, removes her from the car.
 * Called from updateRomance and from 15-player.js.
 * @param {string} msg Reason shown in the toast.
 * Uses/changes: S.date, S.aff, me.pax
 */
function dateFail(msg) {
  if (!S.date) return;
  const m = S.date.m;
  toast(_t('DATE LOST: {0}', msg), 'warn');
  S.aff[m.id] = clamp((S.aff[m.id] || 0) - 12, 0, 100);
  addRep(-2);
  S.date = null;
  me.pax = me.pax.filter(p => !p.date);
}
/**
 * Called when the date passenger reaches the stop. Mood above 80 scores 1, above 50 scores
 * 0.6, otherwise 0.2; then continues as round 1 of a 'ride' date (counts as clean if mood > 50).
 * @param {object} m Entry of MAMAS.
 * Uses/changes: S.date
 */
function rideArrived(m) {
  const d = S.date || {mood: 50};
  S.date = null;
  const sc = d.mood > 80 ? 1 : d.mood > 50 ? 0.6 : 0.2;
  showTalk(m.name, _t('You park by the sea. She watches the waves. Mood: {0}%.', Math.floor(d.mood)), [
    {
      label: 'Continue',
      fn: () => {
        runDate(m, 'ride', 1, sc, d.mood > 50, true);
        return 'keep';
      }
    }
  ]);
}
/**
 * Lowers date mood after a crash. Called from 24-missions.js.
 * @param {number} imp Impact strength; mood drops by 0.6 times it.
 * Uses/changes: S.date.mood
 */
function missionCrashDate(imp) {
  if (S.date) S.date.mood -= imp * 0.6;
}
/* romance missions */
/**
 * Starts her romance mission (200 s limit): florist for roses, two cassette sellers, or a
 * jeweller, depending on m.quest. Refused if another mission is active.
 * @param {object} m Entry of MAMAS.
 * Uses/changes: S.mission, S.mpts, MD.rom
 */
function startRomMission(m) {
  if (S.mission) {
    toast(_t('Finish your current mission first.'), 'warn');
    return;
  }
  MD.rom = {title: _t('Romance: {0}', m.name), rew: 0};
  const d = {m, kind: m.quest, tl: 200};
  S.mission = {id: 'rom', stage: 0, t: 0, d};
  S.mpts = [];
  if (m.quest === 'flowers')
    mkPt(
      'florist',
      NPCS.find(n => n.type === 'florist'),
      'Florist: buy roses ($12)'
    );
  else if (m.quest === 'serenade')
    [0, 1].forEach(k => mkPt('cassette', rsp(150), _t('Cassette seller{0}', k ? ' (B)' : ''), {k}));
  else mkPt('jeweller', rsp(200), 'Jeweller: buy a gift ($40)');
  toast(_t('ROMANCE MISSION: {0}', m.name), 'good');
}
/**
 * Completes the romance mission: +25 affection, +5 reputation, +$20.
 * @param {object} m Entry of MAMAS.
 * Uses/changes: S.mission, S.mpts, m.qdone, S.aff, S.money
 */
function finishRom(m) {
  S.mission = null;
  S.mpts = [];
  m.qdone = 1;
  S.aff[m.id] = clamp((S.aff[m.id] || 0) + 25, 0, 100);
  addRep(5);
  S.money += 20;
  sfxCash();
  showTalk(m.name, _t('"¡Ay, qué detalle más lindo!" She hugs you. (+25 affection, +5 rep, +$20)'), [
    {
      label: 'Continue',
      fn: () => {
        mamaMenu({mama: m});
        return 'keep';
      }
    }
  ]);
}
/* shouts, rent, per-frame */
// What passers-by shout, by what they see (see heckle). The general lines are in heckle itself.
const HECKLE = {
  style: [
    '¡Asere, ese sí que tiene estilo!',
    '¡Mira qué elegancia, compadre! Ni en La Habana de antes.',
    '¡Con ese porte te dejan pasar hasta en el Tropicana!',
    '¡Ese sí sabe vestirse, mi hermano!'
  ],
  bad: [
    '¡Ese motor suena como una olla de presión!',
    '¡Llévalo al cementerio de carros, compay!',
    '¡Eso echa más humo que una locomotora!',
    '¡Mi abuelo tenía un reloj más fiable que ese carro!',
    '¡Se te cae a pedazos, asere!'
  ],
  meh: [
    '¡Ese carro necesita cariño, mi hermano!',
    '¡Oye, ese motor está pidiendo auxilio!',
    '¡Dale un arreglito a ese almendrón, que se queja!'
  ],
  good: [
    '¡Qué bien suena ese motor, compadre!',
    '¡Ese almendrón está como nuevo!',
    '¡Este sí que lo cuida, qué belleza!'
  ],
  stall: ['¡Se te ahogó, mi hermano! ¡Empuja!', '¡Ábrele el capó y échale una oración!'],
  fuel: ['¡Oye, que ya vas en vapor!', '¡Busca gasolina, que el tanque llora!'],
  cart: ['¡Ese caballo trabaja más que el ministro!', '¡Dale zanahorias, que no hay gasolina!'],
  limo: ['¡Cuidado, que ahí va un ministro!', '¡Ese carro es del Palacio, compay!'],
  love: ['¡Viva el amor, compadre!', '¡Ese carro huele a boda!'],
  hot: ['¡Ese carro no es tuyo, ¿verdad?!', '¡Mira quién maneja… con prisa!'],
  shabby: ['¡Compañero, ese traje lo usó mi tío en el 59!', '¡Ese sombrero ya vio tiempos mejores!'],
  dark: ['¡Qué apagón, compadre! No se ve ni el almendrón!', '¡Con esta oscuridad hasta el farol tiene miedo!'],
  full: ['¡Ese taxi va más lleno que la guagua!', '¡Que no se rompa el eje, que van seis!'],
  heat: ['¡Corre, que viene la policía!', '¡Eso, huye, que tú puedes!']
};
/**
 * Makes a nearby pedestrian (25 to 200 px away) shout a random line, shown as floating text and
 * a toast. Avoids repeating the last line; the "out of your league" line only appears
 * near a love interest and with low charisma; high charisma often gives a praise line.
 * Uses/changes: peds, me, S.lastHeck
 */
function heckle() {
  let near = null,
    bd = 200;
  for (const p of peds) {
    const d = Math.hypot(p.x - me.x, p.y - me.y);
    if (d < bd && d > 25) {
      bd = d;
      near = p;
    }
  }
  if (!near) return;
  const mm = mamaList().find(x => Math.hypot(x.x - me.x, x.y - me.y) < 240),
    ch = charisma() + ownTier(),
    L = [
      '¡Asere, esa jevita está fuera de tu liga!',
      '¡Dale, campeón, que tú puedes!',
      '¡Ese almendrón tiene más años que mi abuela!',
      '¡Cuidado, que ese novio no se ríe!'
    ],
    // lines that fit the situation: what they see (the car's shape, the outfit, the passengers, the night, the police)
    H = HECKLE,
    st = me.stolen && me.stolen.t,
    sit = [];
  if (ch >= 8) sit.push(...H.style);
  if (ch <= 2) sit.push(...H.shabby);
  if (!isHorse()) {
    if (me.brk >= 60) sit.push(...H.bad, ...H.bad);
    else if (me.brk >= 35) sit.push(...H.meh);
    else if (me.brk < 12) sit.push(...H.good);
    if (me.fuel < 15) sit.push(...H.fuel);
  }
  if (me.stall) sit.push(...H.stall, ...H.stall);
  if (isHorse()) sit.push(...H.cart, ...H.cart);
  if (st === 'limo') sit.push(...H.limo);
  if (st === 'love') sit.push(...H.love);
  if (me.stolen && !me.stolen.owned && S.hotT > 0) sit.push(...H.hot);
  if (S.apagonT > 0 || S.blackout) sit.push(...H.dark);
  if (me.pax.length >= 5) sit.push(...H.full);
  if (S.heat >= 2) sit.push(...H.heat);
  const fresh = a => a.filter(x => x !== S.lastHeck);
  let t = mm && ch < 6 && Math.random() < 0.3 && S.lastHeck !== L[0] ? L[0] : pick(fresh(L.slice(1)));
  if (sit.length && Math.random() < 0.7) t = pick(fresh(sit).length ? fresh(sit) : sit);
  S.lastHeck = t;
  ftxt(near.x, near.y - 14, t, '#ffd166');
  toast(_t('Someone shouts: {0}', t));
}
/**
 * Per-frame romance update (called from 31-update.js): rent income, compliment-flood and drama
 * cooldown decay, timed heckles (every 80 to 140 s), mission points that follow a love interest,
 * ride-date mood, and the romance mission timeout.
 * @param {number} dt Seconds since last frame.
 * Uses/changes: S.rentAcc, S.hecklT, S.mpts, S.date, S.mission, MAMAS
 */
function updateRomance(dt) {
  S.hecklT -= dt;
  // Rent is $ per minute, so divide by 60 for per second.
  S.rentAcc += (PROPS.reduce((a, p) => a + (S.props[p.id] ? p.rent : 0), 0) / 60) * dt;
  MAMAS.forEach(m => {
    if (m.fl > 0) m.fl = Math.max(0, m.fl - dt / 20);
    if (m.dcd > 0) m.dcd -= dt;
  });
  if (S.hecklT <= 0) {
    S.hecklT = rand(50, 100);
    heckle();
  }
  S.mpts.forEach(p => {
    if (p.follow) {
      const q = mamaPos(p.follow);
      if (q) {
        p.x = q.x;
        p.y = q.y;
        p.hidden = false;
      } else p.hidden = true;
    }
  });
  if (S.date) {
    const dd = S.date;
    if (!me.pax.some(p => p.date)) S.date = null;
    else {
      // slip: sideways speed of the car (component perpendicular to heading). Mood drains above 110,
      // drains faster when stalled, and recovers slowly (faster with the radio on, S.station > 0).
      const slip = Math.abs(-me.vx * Math.sin(me.a) + me.vy * Math.cos(me.a));
      if (slip > 110) dd.mood -= (slip - 110) * 0.05 * dt;
      if (me.stall) dd.mood -= 6 * dt;
      dd.mood = Math.min(100, dd.mood + (S.station > 0 ? 1 : 0.5) * dt);
      if (dd.mood <= 0) dateFail('She asked to get out!');
    }
  }
  if (S.mission && S.mission.id === 'rom') {
    const d = S.mission.d;
    d.tl -= dt;
    if (d.tl <= 0) {
      S.aff[d.m.id] = clamp((S.aff[d.m.id] || 0) - 6, 0, 100);
      failMission('She got tired of waiting.');
    }
  }
}
// Exposed on window for 31-update.js.
window.__romUpdate = updateRomance;
/* drawing */
/**
 * Draws the café, club and fiesta venue signs/props in screen space (camera CX, CY). The
 * club sign glows between 19:00 and 06:00. The beach venue is not drawn here.
 * Uses: VEN, VOPEN, ctx, hourNow()
 */
function drawVenues() {
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  const hr = hourNow(),
    night = hr >= 19 || hr < 6;
  for (const k of ['cafe', 'club', 'fiesta']) {
    const v = VEN[k],
      sx = Math.round(v.x - CX),
      sy = Math.round(v.y - CY);
    if (sx < -60 || sx > VW + 60 || sy < -60 || sy > VH + 40) continue;
    const R = (x, y, w, h, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(sx + x, sy + y, w, h);
      },
      lab = (t, x, y, c) => {
        ctx.fillStyle = '#000';
        ctx.fillText(t, sx + x + 1, sy + y + 1);
        ctx.fillStyle = c;
        ctx.fillText(t, sx + x, sy + y);
      };
    if (k === 'cafe') {
      [-18, 0, 18].forEach((o, i) => {
        R(o - 1, -6, 2, 8, '#6b5a42');
        R(o - 6, -9, 12, 3, ['#e8453c', '#f2c14e', '#3aa0d8'][i]);
        R(o - 3, 0, 6, 3, '#8a5a3a');
      });
      lab(_t('CAFÉ {0}', VOPEN.cafe), 0, -14, '#ffd9a0');
    } else if (k === 'club') {
      R(-26, -24, 52, 11, '#1a0a22');
      R(-26, -24, 52, 1, '#ff4fd8');
      R(-30, -6, 6, 10, '#222');
      R(24, -6, 6, 10, '#222');
      lab('SALÓN ROSADO', 0, -16, night ? '#ff9ae8' : '#8a5a8a');
      if (night) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,79,216,.28)';
        ctx.fillRect(sx - 28, sy - 26, 56, 16);
        ctx.globalCompositeOperation = 'source-over';
      }
      lab(VOPEN.club, 0, -28, '#bda9c4');
    } else {
      for (let i = 0; i < 9; i++)
        R(
          -30 + i * 7,
          -12 + Math.round(Math.sin(i + S.anim * 3)),
          2,
          2,
          ['#e8453c', '#ffd166', '#33e0ff', '#7bd88f'][i % 4]
        );
      R(-31, -14, 1, 16, '#6b5a42');
      R(30, -14, 1, 16, '#6b5a42');
      R(-10, -2, 6, 8, '#222');
      R(6, -2, 6, 8, '#222');
      lab(_t('FIESTA DEL BARRIO {0}', VOPEN.fiesta), 0, -20, '#ffd9a0');
    }
  }
}
/**
 * Paints one property building in local pixel coordinates: x runs along the sidewalk (0 .. w*16), y runs from the sidewalk
 * into the block (0 .. dp*16). The caller has already moved and turned the canvas so the front gate is at the middle of y = 0.
 * Five designs, from a shabby tenement room to a villa with a pool. Uses: ctx, S.anim.
 * @param {object} p Entry of PROPS. @param {boolean} own Whether the player owns it (windows are lit).
 */
function paintProp(p, own) {
  const W = p.w * 16,
    D = p.dp * 16,
    fx = -W / 2,
    fy = 8,
    R = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(fx + x, fy + y, w, h);
    },
    lit = own ? '#ffe9a0' : '#8ab4d8',
    wob = Math.round(Math.sin(S.anim * 3));
  R(0, 0, W, D, '#5b564c');
  if (p.tier === 1) {
    // a crowded tenement yard (a solar): a row of rooms down each side, a dirt courtyard with laundry and a water tank
    R(0, 0, W, D, '#7a6a52');
    for (let k = 0; k < 90; k++) R((k * 37) % W, (k * 53) % D, 2, 1, '#6a5a44');
    R(0, 0, W, 6, '#b9a78a');
    R(W / 2 - 8, 0, 16, 6, '#2a1a10');
    R(W / 2 - 8, 0, 16, 1, '#6b4a2a');
    const tin = ['#8a6a55', '#6f8a94', '#9a9a96', '#a85c3a', '#7a8a6a', '#a07a5a'];
    for (let side = 0; side < 2; side++)
      for (let k = 0; k < 4; k++) {
        const x = side ? W - 42 : 4,
          y = 12 + k * 27,
          c = tin[(k * 2 + side) % 6];
        R(x, y, 38, 25, c);
        for (let r = 0; r < 38; r += 3) R(x + r, y, 1, 25, shade(c, -28));
        R(x, y, 38, 1, shade(c, 30));
        R(x, y + 24, 38, 1, '#3a2a1a');
        R(side ? x : x + 34, y + 9, 4, 8, '#2a1a10');
        R(side ? x + 1 : x + 33, y + 10, 2, 5, k === 0 ? lit : '#4a3a2a');
        if (k % 2 === side) {
          R(x + 6, y + 6, 1, 8, '#444');
          R(x + 3, y + 8, 7, 1, '#444');
        }
      }
    R(46, 28, 36, 1, '#555');
    ['#e86a6a', '#f2c14e', '#fff', '#5ec4b6', '#fff', '#e86a6a', '#8ecae6'].forEach((c, k) =>
      R(48 + k * 5, 29 + (k % 2), 4, 6, c)
    );
    R(46, 70, 36, 1, '#555');
    ['#fff', '#f2c14e', '#e86a6a', '#fff', '#5ec4b6'].forEach((c, k) => R(50 + k * 6, 71 + (k % 2), 5, 5, c));
    R(52, 42, 22, 14, '#3a78c8');
    R(52, 42, 22, 1, '#6aa0e8');
    [
      [54, 44],
      [66, 50],
      [58, 52]
    ].forEach(([a, b]) => R(a, b, 3, 3, '#4a4a4a'));
    R(54, 84, 20, 18, '#6a5a44');
    R(56, 80, 16, 16, '#3a7a3a');
    R(59, 76, 10, 12, '#4a9a4a');
    R(60, 94, 8, 6, '#6a4a2a');
    R(48, 106, 8, 8, '#2d4a8a');
    R(48, 106, 8, 1, '#4a6aba');
    R(66, 108, 6, 6, '#8a6a3a');
    R(74, 110, 5, 5, '#5a5a5a');
    R(0, D - 3, W, 3, '#3a342a');
  } else if (p.tier === 2) {
    // a concrete apartment block: balconies on the street side, a roof full of units, scooters at the back
    R(0, 0, W, D, '#b9b6ae');
    R(0, 0, W, 12, '#e8d8b8');
    for (let k = 0; k < 7; k++) {
      const bx = 5 + k * 18;
      if (k === 3) continue;
      R(bx, 1, 12, 5, '#6a6a6a');
      R(bx + 1, 2, 10, 3, k % 2 ? '#3a8a6a' : '#c8553a');
      R(bx + 4, 6, 4, 4, lit);
    }
    R(W / 2 - 6, 0, 12, 12, '#d9604a');
    R(W / 2 - 4, 3, 8, 9, '#3a2a20');
    R(W / 2 - 6, 0, 12, 2, '#a8402a');
    R(0, 12, W, 2, '#8f8c84');
    R(0, 12, 2, D - 12, '#8f8c84');
    R(W - 2, 12, 2, D - 12, '#8f8c84');
    R(0, D - 2, W, 2, '#8f8c84');
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) {
        const x = 10 + c * 29,
          y = 20 + r * 22;
        if ((r + c) % 3 === 1) {
          R(x, y, 9, 9, '#c9c6be');
          R(x + 1, y + 1, 7, 7, '#5a8aa8');
          R(x + 1, y + 1, 7, 2, '#8abada');
        } else if ((r + c) % 3 === 2) {
          R(x, y + 4, 22, 1, '#555');
          R(x + 1, y + 5, 4, 5, ['#e86a6a', '#fff', '#f2c14e', '#5ec4b6'][(r + c) % 4]);
          R(x + 8, y + 5, 4, 5, '#fff');
          R(x + 15, y + 5, 4, 5, ['#e86a6a', '#fff', '#f2c14e', '#5ec4b6'][(r * 2 + c) % 4]);
        } else {
          R(x, y, 11, 8, '#9a968c');
          R(x + 2, y + 2, 7, 4, '#222');
          R(x + 3, y + 3, 5, 2, '#5a5a5a');
        }
      }
    R(W - 28, D - 36, 20, 20, '#8a8a82');
    R(W - 26, D - 34, 16, 16, '#aaa8a0');
    R(8, D - 22, 40, 14, '#7a7770');
    for (let k = 0; k < 4; k++) {
      R(10 + k * 10, D - 20, 6, 10, ['#d9604a', '#3a78c8', '#2a2a2a', '#f2c14e'][k]);
      R(12 + k * 10, D - 18, 2, 3, '#ddd');
    }
    R(W / 2 + 6, D - 22, 1, 10, '#555');
    R(W / 2 + 2, D - 24, 9, 1, '#555');
  } else if (p.tier === 3) {
    // a family house: fenced garden, a porch with rocking chairs, a clay tile roof, a vegetable garden at the back
    R(0, 0, W, D, '#6aa05a');
    for (let k = 0; k < W; k += 3) R(k, 0, 2, 3, '#f4f0e0');
    R(0, 2, W, 1, '#f4f0e0');
    R(2, 6, 14, 10, '#4a8a4a');
    R(3, 7, 12, 8, '#e8688a');
    R(W - 16, 6, 14, 10, '#4a8a4a');
    R(W - 15, 7, 12, 8, '#f2c14e');
    R(6, 16, W - 12, 14, '#c9b08a');
    R(6, 16, W - 12, 2, '#a89068');
    for (let k = 0; k < 5; k++) R(6 + k * 29, 16, 3, 14, '#f4f0e0');
    R(16, 21, 6, 6, '#7a4a2a');
    R(17, 22, 4, 4, '#a8703a');
    R(W - 24, 21, 6, 6, '#7a4a2a');
    R(W - 23, 22, 4, 4, '#a8703a');
    R(2, 34, W - 4, 56, '#b85c3f');
    for (let k = 36; k < 90; k += 4) R(2, k, W - 4, 1, '#8f4430');
    R(2, 34, W - 4, 2, '#d9805f');
    R(W / 2 - 2, 36, 4, 52, '#d9805f');
    R(W - 30, 50, 8, 12, '#8a8478');
    R(W - 29, 51, 6, 3, '#222');
    R(14, 46, 10, 8, '#8ab4d8');
    // the driveway runs up to the house between the porch steps
    R(W / 2 - 16, 0, 32, 32, '#9a968c');
    R(W / 2 - 16, 0, 1, 32, '#7a766c');
    R(W / 2 + 15, 0, 1, 32, '#7a766c');
    for (let k = 8; k < 32; k += 8) R(W / 2 - 16, k, 32, 1, '#8a867c');
    // the back garden
    R(0, 94, W, 2, '#f4f0e0');
    for (let k = 0; k < 4; k++) R(10, 100 + k * 6, 44, 3, '#5a3a1e');
    for (let k = 0; k < 4; k++) R(10, 99 + k * 6, 44, 1, '#3f8a4a');
    R(W - 44, 98, 30, 26, '#4a9a52');
    R(W - 38, 102, 18, 18, '#3a8a46');
    R(W - 32, 106, 6, 6, '#2f7a3a');
    R(64, 110, 14, 10, '#a8703a');
    R(66, 112, 10, 6, '#7a4a2a');
    R(24, 8 + wob, 5, 3, '#c89a5a');
    R(24, 11 + wob, 2, 1, '#6a4a2a');
    R(27, 8 + wob, 2, 1, '#2a1a10');
    R(0, D - 3, W, 3, '#f4f0e0');
  } else if (p.tier === 4) {
    // a colonial house around a courtyard: arcade on the street, a fountain, clay tiles, stained glass
    R(0, 0, W, D, '#d6a85a');
    R(0, 0, W, 14, '#ecd9a0');
    for (let k = 0; k < 8; k++) {
      R(4 + k * 17, 0, 3, 14, '#f8f0d8');
      if (k < 7) {
        R(8 + k * 17, 3, 12, 11, '#3a2a22');
        R(9 + k * 17, 2, 10, 2, '#3a2a22');
        R(10 + k * 17, 6, 8, 4, k % 2 ? '#c8402a' : '#2a68b8');
      }
    }
    R(0, 14, W, D - 14, '#b85c3f');
    for (let k = 16; k < D; k += 4) R(0, k, W, 1, '#8f4430');
    R(0, 14, W, 2, '#d9805f');
    // courtyard
    const cx = 22,
      cy = 26,
      cw = W - 44,
      ch = D - 40;
    R(cx - 2, cy - 2, cw + 4, ch + 4, '#f8f0d8');
    for (let a = 0; a < cw; a += 6)
      for (let b = 0; b < ch; b += 6) R(cx + a, cy + b, 6, 6, ((a + b) / 6) % 2 ? '#c8b89a' : '#b9a888');
    // the wide carriage gate and the way in
    R(W / 2 - 32, 0, 64, 14, '#a89a80');
    R(W / 2 - 35, 0, 3, 14, '#f8f0d8');
    R(W / 2 + 32, 0, 3, 14, '#f8f0d8');
    R(W / 2 - 36, 1, 3, 3, '#ffd166');
    R(W / 2 + 33, 1, 3, 3, '#ffd166');
    R(W / 2 - 32, 14, 64, 34, '#a89a80');
    for (let k = 20; k < 48; k += 8) R(W / 2 - 32, k, 64, 1, '#98896f');
    R(cx + cw / 2 - 7, cy + ch - 15, 14, 14, '#f8f0d8');
    R(cx + cw / 2 - 6, cy + ch - 14, 12, 12, '#4fa8d8');
    R(cx + cw / 2 - 2 + wob, cy + ch - 10, 4, 4, '#bfe8f8');
    [
      [cx + 1, cy + 1],
      [cx + cw - 7, cy + 1],
      [cx + 1, cy + ch - 7],
      [cx + cw - 7, cy + ch - 7]
    ].forEach(([a, b]) => {
      R(a, b, 6, 6, '#8a4a2a');
      R(a + 1, b + 1, 4, 4, '#3f8a4a');
    });
    for (let k = 0; k < 6; k++) R(10 + k * 20, D - 7, 8, 4, lit);
  } else {
    // a modern villa: gate and wall, a forecourt, lawn and palms, a flat white house, a pool and a back garden
    R(0, 0, W, D, '#5fae5a');
    for (let k = 0; k < W; k += 8) R(k, 4, 6, 6, k % 16 ? '#4a9a52' : '#559f58');
    R(0, 0, W, 4, '#f4f0e8');
    R(0, 3, W, 1, '#c9c2b4');
    R(W / 2 - 16, 0, 32, 4, '#222');
    R(W / 2 - 20, 0, 4, 4, '#f4f0e8');
    R(W / 2 + 16, 0, 4, 4, '#f4f0e8');
    R(W / 2 - 20, 0, 4, 1, '#ffd166');
    R(W / 2 + 16, 0, 4, 1, '#ffd166');
    // the drive widens into a forecourt in front of the house
    R(W / 2 - 16, 4, 32, 30, '#8a8a92');
    R(W / 2 - 32, 32, 64, 16, '#8a8a92');
    R(W / 2 - 16, 4, 32, 1, '#a8a8b0');
    R(W / 2 - 32, 47, 64, 1, '#6a6a72');
    for (let k = 0; k < 4; k++) R(W / 2 - 28 + k * 16, 38, 1, 9, '#e8e8e8');
    // the house
    R(10, 50, W - 20, 22, '#f4f4f0');
    R(10, 50, W - 20, 2, '#c9c9c4');
    R(10, 70, W - 20, 2, '#a8a8a4');
    R(14, 54, 26, 14, '#e0e0da');
    R(18, 56, 18, 10, '#2a4a6a');
    R(18, 56, 18, 2, '#5a8ab8');
    R(W - 50, 54, 34, 14, '#e0e0da');
    for (let k = 0; k < 3; k++) R(W - 46 + k * 10, 56, 8, 10, '#2a4a6a');
    R(W / 2 - 10, 64, 20, 6, '#c8a24a');
    for (let k = 0; k < 6; k++) R(W / 2 - 9 + k * 3, 66, 2, 4, lit);
    // the pool
    R(18, 74, W - 36, 38, '#e8dcc0');
    R(22, 77, W - 44, 32, '#4fc3e8');
    R(22, 77, W - 44, 2, '#8adcf4');
    R(30 + (((S.anim * 6) % 20) | 0), 84, 6, 1, '#bff0fa');
    R(50 + (((S.anim * 5) % 20) | 0), 92, 6, 1, '#bff0fa');
    R(70 + (((S.anim * 4) % 20) | 0), 100, 6, 1, '#bff0fa');
    R(W - 40, 79 + 30, 8, 4, '#fff');
    R(W - 40, 79 + 30, 8, 1, '#e86a6a');
    R(W - 30, 79 + 30, 8, 4, '#fff');
    R(W - 30, 79 + 30, 8, 1, '#f2c14e');
    R(6, 78, 12, 12, '#d9604a');
    R(8, 80, 8, 8, '#f4f0e0');
    // palms and hedges
    [
      [3, 12],
      [W - 10, 12],
      [3, 50],
      [W - 10, 50],
      [3, 114],
      [W - 10, 114],
      [W / 2 - 4, 114]
    ].forEach(([a, b]) => {
      R(a + 3, b + 3, 2, 2, '#6a4a2a');
      R(a, b + 2, 8, 2, '#2f8a4a');
      R(a + 3, b - 1, 2, 8, '#2f8a4a');
      R(a + 1, b, 6, 6, '#3fae5a');
    });
    R(0, D - 3, W, 3, '#3f8a4a');
  }
  // a home that is not yours has its gate shut
  if (p.bays && !own) {
    const g = p.bays[0];
    R(g[0] * 16, 0, g[2] * 16, 3, '#2a2a30');
    for (let k = 0; k < g[2] * 16; k += 4) R(g[0] * 16 + k, 0, 1, 6, '#6a6a74');
  }
  // the shaded edge along the back and the right side
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(fx + W - 2, fy, 2, D);
  ctx.fillRect(fx, fy + D - 2, W, 2);
}
/**
 * Draws the property buildings on screen: the building itself (a different design for each tier, drawn over the lot behind
 * the sidewalk), a for-sale sign if unowned or a blue flag if owned, and the name (and price) when the player is within 110 px.
 * Uses: PROPS, S.props, ctx, me, paintProp
 */
function drawProps() {
  for (const p of PROPS) {
    const sx = Math.round(p.x - CX),
      sy = Math.round(p.y - CY),
      big = Math.max(p.w, p.dp) * 16 + 24;
    if (sx < -big || sx > VW + big || sy < -big || sy > VH + big) continue;
    const own = S.props[p.id];
    ctx.save();
    ctx.translate(sx, sy);
    // turn so that +y points into the block
    ctx.rotate(Math.atan2(p.d[0], -p.d[1]));
    paintProp(p, own);
    // the sign or flag stands at the right corner of the front, on the sidewalk side
    const R = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(p.w * 8 - 14 + x, 6 + y, w, h);
    };
    if (own) {
      R(0, 0, 1, -14, '#6b5a42');
      R(1, -14, 6, 3, '#5aa0ff');
    } else {
      R(0, 0, 1, -10, '#6b5a42');
      R(-4, -10, 11, 6, '#fff');
      R(-4, -10, 11, 1, '#c33');
      R(-2, -8, 7, 1, '#c33');
      R(-2, -6, 5, 1, '#c33');
    }
    ctx.restore();
    if (Math.hypot(p.x - me.x, p.y - me.y) < 110) {
      const up = p.d[1] === 1 ? 34 : -22;
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(p.n.slice(0, 30), sx + 1, sy + up + 1);
      ctx.fillStyle = own ? '#5aa0ff' : '#ffd166';
      ctx.fillText(p.n.slice(0, 30), sx, sy + up);
      if (!own) {
        ctx.fillStyle = '#fff';
        ctx.fillText(_t('FOR SALE ${0}', p.price), sx, sy + up + (p.d[1] === 1 ? 8 : -7));
      }
    }
  }
}
/**
 * Draws the love interests that are at a venue, with a small bob, a heart once affection is 30
 * or more, and her name when the player is within 90 px.
 * Uses: MAMAS, mamaPos, S.aff, ctx, FEM()
 */
function drawMamas() {
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  MAMAS.forEach((m, i) => {
    const p = mamaPos(m);
    if (!p) return;
    const sx = Math.round(p.x - CX),
      sy = Math.round(p.y - CY);
    if (sx < -20 || sx > VW + 20 || sy < -30 || sy > VH + 20) return;
    const b = Math.round(Math.sin(S.anim * 5 + i)),
      R = (x, y, w, h, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(sx + x, sy + y + b, w, h);
      };
    ctx.fillStyle = 'rgba(20,10,30,.3)';
    ctx.fillRect(sx - 3, sy + 3, 7, 2);
    if (FEM()) {
      R(-2, -3, 5, 5, m.col);
      R(-2, 2, 2, 3, '#2a2a3a');
      R(1, 2, 2, 3, '#2a2a3a');
      R(-4, -3, 2, 4, m.col);
      R(3, -3, 2, 4, m.col);
      R(-1, -6, 3, 3, SKINS[(i + 1) % 5]);
      R(-1, -7, 3, 2, i % 2 ? '#2a1a10' : '#1b1010');
    } else {
      R(-2, -2, 5, 6, m.col);
      R(-3, 2, 7, 2, m.col);
      R(-1, -5, 3, 3, '#d9a066');
      R(-1, -6, 3, 2, '#1b1010');
      R(-2, -5, 1, 4, '#1b1010');
    }
    ctx.fillStyle = '#ff4f8a';
    if ((S.aff[m.id] || 0) >= 30) {
      ctx.fillRect(sx - 2, sy - 12 + b, 2, 2);
      ctx.fillRect(sx + 1, sy - 12 + b, 2, 2);
      ctx.fillRect(sx - 1, sy - 10 + b, 3, 2);
    }
    if (Math.hypot(p.x - me.x, p.y - me.y) < 90) {
      ctx.fillStyle = '#000';
      ctx.fillText(m.name, sx + 1, sy + 13);
      ctx.fillStyle = '#ffb3d9';
      ctx.fillText(m.name, sx, sy + 12);
    }
  });
}
