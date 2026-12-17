/* ==================== spots & NPC placement ==================== */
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
const USED = [],
  spr0 = mulberry(31337);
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
    if (ok) {
      USED.push(p);
      return p;
    }
  }
  return SPOTS[Math.floor(spr0() * SPOTS.length)];
}
const NPCS = [];
const NCOL = ['#e86a6a', '#f2c14e', '#5ec4b6', '#8ecae6', '#fff', '#9b6bd0', '#ff9f68', '#9be3c4'];
const GIVERS = [
  ['gas', 'Yoel'],
  ['pig', 'Don Ernesto'],
  ['blackout', 'Marisel'],
  ['chicken', 'Doña Marta'],
  ['wifi', 'Yadiel'],
  ['party', 'Tía Caridad'],
  ['repair', 'Orestes']
];
GIVERS.forEach(([mid, name]) => {
  const p = takeSpot(260);
  NPCS.push({type: 'giver', mid, name, x: p.x, y: p.y, col: NCOL[Math.floor(spr0() * NCOL.length)]});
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
for (let i = 0; i < 2; i++) {
  const p = takeSpot(300);
  NPCS.push({type: 'fixer', name: 'El que arregla todo', x: p.x, y: p.y, col: '#ff9f1c'});
}

const VEN = {cafe: takeSpot(280), club: takeSpot(280), fiesta: takeSpot(280)};
VEN.beach = {x: ((BEACHES[0].x0 + BEACHES[0].x1) / 2 + 7) * TS, y: (MCH + 3.5) * TS};
