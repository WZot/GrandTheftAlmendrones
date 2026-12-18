/* ==================== big map & waypoints ==================== */
// Full-screen map (M key): waypoint handling, POI list and map drawing.
// Depends on: S, me, cars, cps, paradas, miniBase (pre-rendered map), NPCS, PROPS, VEN, GAS_Z, CHOP_Z, GARAGE_Z.
// Called from: 34-input.js (openMap, closeMap), 33-hud.js (drawMap), 18-theft.js (S.wps use), 24..27 (S.mpts, S.wps).
S.wps = [];
S.mapMX = -1;
S.mapMY = -1;
// mapcv: big map canvas; mc: its 2D context
const mapcv = $('mapcv'),
  mc = mapcv.getContext('2d');
// MSC: map pixels per tile (the world is MW x MH tiles). The canvas takes the shape of the map (at most 602 x 430), so there is no
// empty strip beside it when the map is taller than wide.
const MSC = Math.min(602 / MW, 430 / MH);
mapcv.width = Math.round(MW * MSC);
mapcv.height = Math.round(MH * MSC);
// LMS: landmark bus stops (paradas flagged lm)
const LMS = paradas.filter(p => p.lm);
/**
 * Opens the big map overlay (M key) if the game is in play mode.
 * Uses/changes: S.mode, DOM
 */
function openMap() {
  if (S.mode !== 'play') return;
  S.mode = 'map';
  $('bigmap').classList.remove('hidden');
}
/**
 * Closes the big map and returns to play mode.
 * Uses/changes: S.mode, DOM
 */
function closeMap() {
  $('bigmap').classList.add('hidden');
  if (S.mode === 'map') S.mode = 'play';
}
/**
 * Adds a waypoint (max 6; the oldest is dropped) and plays a sound.
 * @param {number} x - world x in pixels
 * @param {number} y - world y in pixels
 * @param {string} [label] - name, default "Waypoint"
 * Uses/changes: S.wps
 */
function addWp(x, y, label) {
  if (S.wps.length >= 6) S.wps.shift();
  S.wps.push({x, y, label: label || 'Waypoint'});
  sfxBoard();
}
/**
 * Builds the list of points of interest for the map: chop shop (once known), garage, gas stations, landmarks, NPCs, quest givers, mission points, venues, properties and girlfriends' homes. Used both for drawing and for click and hover picking.
 * @returns {Array<{x:number,y:number,n:string,c:string,k:string,t?:string}>} x, y world pixels; n name; c colour; k kind code (g garage, f fuel, q quest, m mission, l landmark, n other); t NPC subtype
 * Uses/changes: S (chopKnown, shortage, done, mpts, props), NPCS, VEN, PROPS
 */
function mapPOIs() {
  const a = [];
  if (S.chopKnown) a.push({x: CHOP_Z.x, y: CHOP_Z.y, n: 'Desguace (chop shop)', c: '#ff9f1c', k: 'm'});
  a.push({x: GARAGE_Z.x, y: GARAGE_Z.y, n: 'Taller de Chicho (garage)', c: '#ffd166', k: 'g'});
  GAS_Z.forEach((z, i) =>
    a.push({
      x: z.x,
      y: z.y,
      n: _t(
        'Gas station {0}{1}',
        i + 1,
        S.shortage > 0
          ? _t(' — CLOSED (shortage)')
          : stockOf(i) < 0.5
            ? _t(' — OUT OF FUEL')
            : _t(' — fuel {0}%', Math.round(stockOf(i)))
      ),
      c: S.shortage > 0 || stockOf(i) < 0.5 ? '#ff4d6d' : '#ff7aa2',
      k: 'f'
    })
  );
  LMS.forEach(p => a.push({x: p.x, y: p.y, n: p.name, c: '#fff', k: 'l'}));
  NPCS.forEach(n => {
    if (n.type === 'giver') {
      if (!S.done[n.mid]) a.push({x: n.x, y: n.y, n: n.name + ': ' + MD[n.mid].title, c: '#ffd166', k: 'q'});
    } else
      a.push({
        x: n.x,
        y: n.y,
        n: n.name,
        c:
          n.type === 'icecream'
            ? '#ffb3d9'
            : n.type === 'food'
              ? '#e8a05a'
              : n.type === 'coffee'
                ? '#c9926b'
                : n.type === 'domino'
                  ? '#cfcfcf'
                  : n.type === 'fixer'
                    ? '#ff9f1c'
                    : n.type === 'fuel'
                      ? '#ffb347'
                      : MAPC[n.type] || '#9be3c4',
        k: 'n',
        t: n.type
      });
  });
  S.mpts.forEach(p => {
    if (!p.hidden) a.push({x: p.x, y: p.y, n: p.label, c: '#b388ff', k: 'm'});
  });
  [
    ['cafe', 'Café (romance)'],
    ['club', 'Salón Rosado (club)'],
    ['fiesta', 'Fiesta del barrio'],
    ['beach', 'Chiringuito & beach']
  ].forEach(([k, n]) => a.push({x: VEN[k].x, y: VEN[k].y, n: n + ' · ' + VOPEN[k], c: '#ff9ac0', k: 'n', t: 'v'}));
  PROPS.forEach(p =>
    a.push({
      x: p.x,
      y: p.y,
      n: p.n + (S.props[p.id] ? ' (yours)' : _t(' — for sale ${0}', p.price)),
      c: S.props[p.id] ? '#5aa0ff' : '#ff7a7a',
      k: 'n',
      t: 'home'
    })
  );
  mamaList().forEach(m => a.push({x: m.x, y: m.y, n: m.label, c: '#ff6fa5', k: 'n', t: 'mama'}));
  return a;
}
/**
 * Handles a click on the map canvas. Clicking an existing waypoint removes it. A left click on a POI (within 14 map pixels) adds a waypoint there; elsewhere it adds one on the clicked tile, or on the nearest non-solid tile within 9 tiles.
 * @param {MouseEvent} e - the click event
 * @param {boolean} right - true for right click (only removes waypoints)
 * Uses/changes: S.wps
 */
function mapClick(e, right) {
  const r = mapcv.getBoundingClientRect(),
    mx = ((e.clientX - r.left) * mapcv.width) / r.width,
    my = ((e.clientY - r.top) * mapcv.height) / r.height;
  for (let i = 0; i < S.wps.length; i++) {
    const w = S.wps[i];
    if (Math.hypot((w.x / TS) * MSC - mx, (w.y / TS) * MSC - my) < 9) {
      S.wps.splice(i, 1);
      return;
    }
  }
  if (right) return;
  const wx = (mx / MSC) * TS,
    wy = (my / MSC) * TS;
  let best = null,
    bd = 14;
  mapPOIs().forEach(p => {
    const d = Math.hypot((p.x / TS) * MSC - mx, (p.y / TS) * MSC - my);
    if (d < bd) {
      bd = d;
      best = p;
    }
  });
  if (best) addWp(best.x, best.y, best.n);
  else {
    let tx = Math.floor(wx / TS),
      ty = Math.floor(wy / TS);
    if (solidTile(tx, ty)) {
      let f = null;
      for (let r = 1; r <= 9 && !f; r++)
        for (let dy = -r; dy <= r && !f; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            if (!solidTile(tx + dx, ty + dy)) {
              f = [tx + dx, ty + dy];
              break;
            }
          }
      if (!f) {
        toast(_t('Pick a spot on land.'));
        return;
      }
      tx = f[0];
      ty = f[1];
    }
    addWp((tx + 0.5) * TS, (ty + 0.5) * TS, 'Waypoint');
  }
}
mapcv.addEventListener('click', e => mapClick(e, false));
mapcv.addEventListener('contextmenu', e => {
  e.preventDefault();
  mapClick(e, true);
});
mapcv.addEventListener('mousemove', e => {
  const r = mapcv.getBoundingClientRect();
  S.mapMX = ((e.clientX - r.left) * mapcv.width) / r.width;
  S.mapMY = ((e.clientY - r.top) * mapcv.height) / r.height;
});
mapcv.addEventListener('mouseleave', () => {
  S.mapMX = -1;
});
$('wpGarage').onclick = () => addWp(GARAGE_Z.x, GARAGE_Z.y, 'Taller de Chicho (garage)');
$('wpGas').onclick = () => {
  let b = GAS_Z[0],
    bd = 1e9;
  GAS_Z.forEach(z => {
    const d = Math.hypot(z.x - me.x, z.y - me.y) + (stockOf(GAS_Z.indexOf(z)) < 10 ? 4000 : 0); // a dry station counts as far away
    if (d < bd) {
      bd = d;
      b = z;
    }
  });
  addWp(b.x, b.y, 'Gas station');
};
$('wpClear').onclick = () => {
  S.wps.length = 0;
};
$('mapClose').onclick = closeMap;
// MAPC: map marker colour by NPC type
const MAPC = {
  icecream: '#ffb3d9',
  food: '#e8a05a',
  coffee: '#d9a066',
  domino: '#f1f1f1',
  fixer: '#ff9f1c',
  fuel: '#ffb347',
  peanuts: '#d9a066',
  guarapo: '#9bc46a',
  cigar: '#c9a27a',
  paper: '#f1e6c8',
  gossip: '#7bd88f',
  florist: '#ff8fb8',
  realtor: '#8ab4ff',
  tailor: '#c59bff',
  v: '#ff9ac0',
  mama: '#ff6fa5'
};
/**
 * Draws the big map each frame: base map, street names, waiting passengers, drop-offs, checkpoints, fleet and chasing cars, POI markers, waypoints, the line to the first waypoint, the player arrow, and a tooltip with distance.
 * Uses/changes: reads S, me, cars, cps, paradas; draws to mc
 */
function drawMap() {
  const g = mc,
    sc = MSC;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#0b1a24';
  g.fillRect(0, 0, mapcv.width, mapcv.height);
  g.drawImage(miniBase, 0, 0, MW * sc, MH * sc);
  g.font = 'bold 8px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  // street names
  g.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i <= BX; i++) {
    if (i % 2 === 0) {
      g.fillText(VST[i].slice(0, 9), (i * P + 2) * sc, 5);
    }
  }
  g.textAlign = 'left';
  for (let j = 0; j < BY; j++) {
    g.fillText(HST[j].slice(0, 8), 2, (j * P + 2) * sc - 6);
  }
  // world pixels to map pixels
  const P2 = (x, y) => [(x / TS) * sc, (y / TS) * sc];
  // paradas waiting
  paradas.forEach(p => {
    if (p.q.length) {
      const [x, y] = P2(p.x, p.y);
      g.fillStyle = p.q.some(q => q.trait === 'free') ? '#b6ff3d' : '#ffd166';
      g.fillRect(x - 1, y - 1, 3, 3);
    }
  });
  // drop-offs
  new Set(me.pax.map(p => p.dest)).forEach(d => {
    const [x, y] = P2(d.x, d.y);
    g.strokeStyle = '#33e0ff';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, 6 + Math.sin(S.anim * 5), 0, 7);
    g.stroke();
  });
  cps.forEach(c => {
    const [x, y] = P2(c.x, c.y);
    g.fillStyle = '#ff4d4d';
    g.fillRect(x - 3, y - 3, 7, 7);
    g.fillStyle = '#fff';
    g.fillRect(x - 1, y - 1, 3, 3);
  });
  cars.forEach(c => {
    if (c.kind === 'fleet') {
      const [x, y] = P2(c.x, c.y);
      g.fillStyle = '#2ec4b6';
      g.fillRect(x - 1, y - 1, 3, 3);
    } else if (c.kind === 'cop' && c.state === 'chase') {
      const [x, y] = P2(c.x, c.y);
      g.fillStyle = Math.floor(S.anim * 6) % 2 ? '#ff3030' : '#3070ff';
      g.fillRect(x - 2, y - 2, 4, 4);
    }
  });
  // POIs
  g.textAlign = 'center';
  mapPOIs().forEach(p => {
    const [x, y] = P2(p.x, p.y);
    if (p.k === 'g') {
      g.fillStyle = '#000';
      g.fillRect(x - 7, y - 7, 14, 14);
      g.fillStyle = p.c;
      g.fillRect(x - 6, y - 6, 12, 12);
      g.fillStyle = '#2a1b2d';
      g.fillText('G', x, y + 1);
    } else if (p.k === 'f') {
      g.fillStyle = '#000';
      g.fillRect(x - 7, y - 7, 14, 14);
      g.fillStyle = p.c;
      g.fillRect(x - 6, y - 6, 12, 12);
      g.fillStyle = '#2a1b2d';
      g.fillText('⛽', x, y + 1);
    } else if (p.k === 'q') {
      g.fillStyle = '#000';
      g.fillRect(x - 5, y - 6, 11, 12);
      g.fillStyle = '#ffd166';
      g.fillRect(x - 4, y - 5, 9, 10);
      g.fillStyle = '#2a1b2d';
      g.fillText('?', x, y + 1);
    } else if (p.k === 'n') {
      const col = MAPC[p.t] || p.c;
      g.fillStyle = '#000';
      g.fillRect(x - 9, y - 9, 19, 19);
      g.fillStyle = '#fff';
      g.fillRect(x - 8, y - 8, 17, 17);
      g.fillStyle = col;
      g.fillRect(x - 7, y - 7, 15, 15);
      g.fillStyle = '#14091a';
      g.font = 'bold 13px sans-serif';
      g.textBaseline = 'middle';
      g.fillText(
        {
          icecream: 'I',
          food: 'P',
          coffee: 'C',
          domino: 'D',
          fixer: 'F',
          fuel: 'L',
          peanuts: 'M',
          guarapo: 'U',
          cigar: 'T',
          paper: 'N',
          gossip: 'G',
          florist: 'R',
          realtor: 'H',
          tailor: 'S',
          v: '♥',
          home: '⌂',
          mama: '♥'
        }[p.t] || '?',
        x,
        y + 1
      );
      g.textBaseline = 'middle';
    } else if (p.k === 'm') {
      g.fillStyle = '#000';
      g.beginPath();
      g.arc(x, y, 6, 0, 7);
      g.fill();
      g.fillStyle = '#ff9f1c';
      g.beginPath();
      g.arc(x, y, 5, 0, 7);
      g.fill();
    } else {
      g.fillStyle = '#000';
      g.beginPath();
      g.arc(x, y, 4, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x, y, 3, 0, 7);
      g.fill();
      g.font = 'bold 8px monospace';
      g.fillStyle = '#000';
      g.fillText(p.n.slice(0, 16), x + 1, y - 8);
      g.fillStyle = '#fff';
      g.fillText(p.n.slice(0, 16), x, y - 9);
    }
  });
  // waypoints
  S.wps.forEach((w, i) => {
    const [x, y] = P2(w.x, w.y);
    g.fillStyle = '#000';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 6, y - 14);
    g.lineTo(x + 6, y - 14);
    g.fill();
    g.fillStyle = '#ff4fd8';
    g.beginPath();
    g.arc(x, y - 15, 7, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.fillText(String(i + 1), x, y - 14);
  });
  // line from player to first waypoint
  if (S.wps[0]) {
    const [a, b] = P2(me.x, me.y),
      [c, d] = P2(S.wps[0].x, S.wps[0].y);
    g.strokeStyle = 'rgba(255,79,216,.7)';
    g.setLineDash([4, 4]);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d);
    g.stroke();
    g.setLineDash([]);
  }
  // player
  {
    const [x, y] = P2(me.x, me.y);
    g.save();
    g.translate(x, y);
    g.rotate(me.a);
    g.fillStyle = '#000';
    g.beginPath();
    g.moveTo(8, 0);
    g.lineTo(-6, -6);
    g.lineTo(-6, 6);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(6, 0);
    g.lineTo(-4, -4);
    g.lineTo(-4, 4);
    g.fill();
    g.restore();
  }
  // tooltip
  let tip = 'Click anywhere to drop a waypoint.';
  if (S.mapMX >= 0) {
    let best = null,
      bd = 14;
    mapPOIs().forEach(p => {
      const d = Math.hypot((p.x / TS) * sc - S.mapMX, (p.y / TS) * sc - S.mapMY);
      if (d < bd) {
        bd = d;
        best = p;
      }
    });
    const wx = (S.mapMX / sc) * TS,
      wy = (S.mapMY / sc) * TS;
    // nearest street intersection indices (blocks are P tiles apart, offset 2)
    const ni = clamp(Math.round((wx / TS - 2) / P), 0, BX),
      nj = clamp(Math.round((wy / TS - 2) / P), 0, BY);
    // distance in metres: 6 world pixels is taken as 1 m
    tip = best
      ? best.n + ' — ' + Math.round(Math.hypot(best.x - me.x, best.y - me.y) / 6) + ' m'
      : 'Near ' + HST[nj] + ' y ' + VST[ni] + ' — ' + Math.round(Math.hypot(wx - me.x, wy - me.y) / 6) + ' m';
  }
  const t = $('mapTip');
  if (t.textContent !== tip) t.textContent = tip;
}
