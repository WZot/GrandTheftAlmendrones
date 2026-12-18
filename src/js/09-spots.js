// Sidewalk spots and fixed NPC placement. Builds SPOTS (usable sidewalk positions), picks spread-out spots for the
// mission givers, gossips, cafe, domino players and fixers, and for the date venues (VEN).
// Depends on: tiles, idx, T, paradas, GARAGE_Z, BEACHES, MCH, TS, mulberry. Used by 18-theft.js, 24-missions.js,
// 25-npcs.js (NPCS), 26-animals.js (SPOTS), 22-bigmap.js, 27-romance.js (takeSpot, VEN).

/* ==================== spots & NPC placement ==================== */
// Candidate sidewalk positions: {x, y (tile centre in pixels), d (unit vector pointing from the spot to the adjacent road), tx, ty (tile)}.
// Only tiles on a straight sidewalk strip with road on one side are included.
const SPOTS = [];
for (let ty = 1; ty < MCH; ty++)
  for (let tx = 1; tx < MW - 1; tx++) {
    if (tiles[idx(tx, ty)] !== T.SIDE) continue;
    const tl = tiles[idx(tx - 1, ty)] === T.SIDE,
      tr = tiles[idx(tx + 1, ty)] === T.SIDE,
      tu = tiles[idx(tx, ty - 1)] === T.SIDE,
      td = tiles[idx(tx, ty + 1)] === T.SIDE;
    let d = null;
    if (tiles[idx(tx, ty - 1)] === T.ROAD && tl && tr) d = [0, -1];
    else if (tiles[idx(tx, ty + 1)] === T.ROAD && tl && tr) d = [0, 1];
    else if (tiles[idx(tx - 1, ty)] === T.ROAD && tu && td) d = [-1, 0];
    else if (tiles[idx(tx + 1, ty)] === T.ROAD && tu && td) d = [1, 0];
    if (d) SPOTS.push({x: (tx + 0.5) * TS, y: (ty + 0.5) * TS, d, tx, ty});
  }
// USED = spots already handed out by takeSpot(). spr0 = seeded random generator, so placement is the same every run.
const USED = [],
  spr0 = mulberry(31337);
/**
 * Picks a random spot from SPOTS that is at least minD pixels from every spot already used, 50 px from any pickup
 * point and 90 px from the garage zone, and marks it as used. After 500 failed tries it returns a random spot anyway
 * (which is not marked as used).
 * @param {number} [minD=150] Minimum distance in pixels to other used spots.
 * @returns {{x:number,y:number,d:number[],tx:number,ty:number}} A SPOTS entry.
 * Uses/changes: reads SPOTS, paradas, GARAGE_Z; pushes to USED; advances spr0.
 */
function takeSpot(minD) {
  for (let t = 0; t < 500; t++) {
    const p = SPOTS[Math.floor(spr0() * SPOTS.length)];
    let ok = true;
    for (const u of USED)
      if (Math.hypot(u.x - p.x, u.y - p.y) < (minD || 150)) {
        ok = false;
        break;
      }
    if (ok)
      for (const q of paradas)
        if (Math.hypot(q.x - p.x, q.y - p.y) < 50) {
          ok = false;
          break;
        }
    if (ok && Math.hypot(GARAGE_Z.x - p.x, GARAGE_Z.y - p.y) < 90) ok = false;
    if (ok && Math.hypot(CHOP_Z.x - p.x, CHOP_Z.y - p.y) < 90) ok = false;
    if (ok) {
      USED.push(p);
      return p;
    }
  }
  return SPOTS[Math.floor(spr0() * SPOTS.length)];
}
// Fixed NPCs standing on the sidewalk: {type, name, x, y, col, mid (givers only)}. Types: giver, gossip, coffee, domino, fixer.
// Filled below; col is the shirt colour.
const NPCS = [];
// Shirt colours for NPC sprites.
const NCOL = ['#e86a6a', '#f2c14e', '#5ec4b6', '#8ecae6', '#fff', '#9b6bd0', '#ff9f68', '#9be3c4'];
// Mission givers as [mission id, name]; one NPC is placed for each, at least 260 px from other used spots.
const GIVERS = [
  ['gas', 'Yoel'],
  ['pig', 'Don Ernesto'],
  ['blackout', 'Marisel'],
  ['chicken', 'Doña Marta'],
  ['wifi', 'Yadiel'],
  ['party', 'Tía Caridad'],
  ['repair', 'Orestes'],
  ['balsero', 'Rolando'],
  ['radio', 'Bebo'],
  ['photo', 'Mr. Dalton']
];
GIVERS.forEach(([mid, name]) => {
  const p = takeSpot(260);
  NPCS.push({type: 'giver', mid, name, x: p.x, y: p.y, col: NCOL[Math.floor(spr0() * NCOL.length)]});
});
// The zoo keeper stands on the main path inside the zoo gate (the zoo is the park of kind 'zoo', if the map has one).
{
  const zoo = PARKS.find(p => p.kind === 'zoo');
  if (zoo)
    NPCS.push({
      type: 'zoo',
      name: 'Guardián del Zoológico',
      x: (zoo.xm + 1) * TS,
      y: (zoo.y1 - 5) * TS,
      col: '#3f8f4a'
    });
}
// The Palacio de la Unidad: a secretary on the forecourt (the job hub) and two guards by the gate.
{
  const pal = PARKS.find(p => p.kind === 'palace');
  if (pal) {
    NPCS.push({
      type: 'palace',
      name: 'El Secretario del Palacio',
      x: (pal.xc + 2.5) * TS,
      y: (pal.y0 + 11) * TS,
      col: '#2b2b3a'
    });
    [-5, 5].forEach(dx =>
      NPCS.push({
        type: 'guard',
        name: 'Guardia del Palacio',
        x: (pal.xc + dx + 0.5) * TS,
        y: (pal.y1 - 1.2) * TS,
        col: '#5b6a3a'
      })
    );
  }
}
// Ice cream and food vendors in the parks: each park gets one stall on a paved path tile with open ground around it, the lakes
// and the zoo get both. Their positions come from the seeded generator, so they are the same in every run.
PARKS.forEach((pk, pi) => {
  const kinds =
    pk.kind === 'palace'
      ? []
      : pk.kind === 'zoo' || pk.kind === 'lake'
        ? ['icecream', 'food']
        : [pi % 2 ? 'food' : 'icecream'];
  for (const type of kinds) {
    const cand = [];
    for (let ty = pk.y0 + 2; ty <= pk.y1 - 2; ty++)
      for (let tx = pk.x0 + 2; tx <= pk.x1 - 2; tx++) {
        if (tiles[idx(tx, ty)] !== T.PLAZA) continue;
        let open = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const t = tiles[idx(tx + dx, ty + dy)];
            if (t === T.PLAZA || t === T.GRASS) open++;
          }
        if (open >= 9) cand.push({x: (tx + 0.5) * TS, y: (ty + 0.5) * TS});
      }
    for (let t = 0; t < 200 && cand.length; t++) {
      const c = cand[Math.floor(spr0() * cand.length)];
      if (NPCS.some(n => Math.hypot(n.x - c.x, n.y - c.y) < 70)) continue;
      NPCS.push(
        type === 'icecream'
          ? {type, name: 'El heladero (helados)', x: c.x, y: c.y, col: '#ff9ac0'}
          : {type, name: 'Doña Tomasa (frituras)', x: c.x, y: c.y, col: '#e8a05a'}
      );
      break;
    }
  }
});
for (let i = 0; i < 5; i++) {
  const p = takeSpot(170);
  NPCS.push({
    type: 'gossip',
    name: 'El vecino que lo sabe todo',
    x: p.x,
    y: p.y,
    col: NCOL[Math.floor(spr0() * NCOL.length)]
  });
}
for (let i = 0; i < 3; i++) {
  const p = takeSpot(200);
  NPCS.push({type: 'coffee', name: 'Doña Lourdes (cafecito)', x: p.x, y: p.y, col: '#d98a8a'});
}
for (let i = 0; i < 3; i++) {
  const p = takeSpot(200);
  NPCS.push({type: 'domino', name: 'Veteranos del dominó', x: p.x, y: p.y, col: '#cfcfcf'});
}
// The fuel sellers: Papo sells jerry cans from the sidewalk when the stations are dry. Two of them, far apart.
for (let i = 0; i < 2; i++) {
  const p = takeSpot(420);
  NPCS.push({type: 'fuel', name: 'Papo, el de las latas', x: p.x, y: p.y, col: '#d9a066'});
}
// Street vendors on the sidewalks: peanuts, guarapo, cigars and the newspaper boys (see 26d-vendors.js).
[
  ['peanuts', 'El manisero (maní)', '#d9a066', 3],
  ['guarapo', 'El guarapero (guarapo)', '#9bc46a', 2],
  ['cigar', 'El tabaquero (tabacos)', '#c9a27a', 2],
  ['paper', 'El voceador (periódico)', '#e0c060', 3]
].forEach(([type, name, col, n]) => {
  for (let i = 0; i < n; i++) {
    const p = takeSpot(260);
    NPCS.push({type, name, x: p.x, y: p.y, col});
  }
});
for (let i = 0; i < 2; i++) {
  const p = takeSpot(300);
  NPCS.push({type: 'fixer', name: 'El que arregla todo', x: p.x, y: p.y, col: '#ff9f1c'});
}

// Date venues: cafe, club and fiesta are SPOTS entries; beach is a point {x, y} in pixels on the first beach, in the sea-side sand.
const VEN = {cafe: takeSpot(280), club: takeSpot(280), fiesta: takeSpot(280)};
VEN.beach = {x: ((BEACHES[0].x0 + BEACHES[0].x1) / 2 + 7) * TS, y: (MCH + 3.5) * TS};
