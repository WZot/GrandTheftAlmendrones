// Draws the whole city once into the offscreen canvas "world" (ground, buildings, road markings, bridges, landmarks,
// park and beach details, palm trunks), builds the palm sprites, and makes the minimap base image.
// Depends on: the map data in 08-map.js, constants in 07-constants.js, shade, mixc, mulberry, clamp, ri, pk.
// Used by: 32-render.js (draws world, palmSpr, palmSh), 22-bigmap.js and 33-hud.js (miniBase), 36-main.js.
// Texture speckles use Math.random, so the pixels differ a little on every load.

/* ==================== world pre-render ==================== */
// Offscreen canvas of the whole map (WPX x HPX pixels). Drawn once at load; 32-render.js copies the visible part each frame.
const world = document.createElement('canvas');
world.width = WPX;
world.height = HPX;
const wg = world.getContext('2d');
wg.imageSmoothingEnabled = false;
// Palm crown sprite and its shadow, both 44 x 44 px canvases. Created at the end of decor().
let palmSpr = null,
  palmSh = null;
/**
 * Paints the static world into the "world" canvas: ground texture per tile, building roofs, curbs, building shadows,
 * lane markings, crosswalks and park bridges. Then calls decor() for landmarks and details.
 * Uses/changes: reads tiles, idx, tileAt, T, MW, MH, MCH, BX, BY, P; draws to wg; may push to signs through drawB.
 */
function renderWorld() {
  const g = wg;
  const R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  // Ground pass: one tile at a time, by tile type. Buildings are drawn by drawB.
  for (let ty = 0; ty < MH; ty++)
    for (let tx = 0; tx < MW; tx++) {
      const t = tiles[idx(tx, ty)],
        X = tx * TS,
        Y = ty * TS;
      if (t === T.SEA) {
        const d = ty - MCH - 1;
        R(X, Y, 16, 16, mixc('#23a2b4', '#0f5f7e', clamp(d / 16, 0, 1)));
        for (let k = 0; k < 3; k++) R(X + ri(0, 15), Y + ri(0, 15), 2, 1, 'rgba(255,255,255,.12)');
        if (tiles[idx(tx, ty - 1)] === T.SAND) R(X, Y, 16, 4, 'rgba(255,255,255,.3)');
      } else if (t === T.WALL && ty === MCH) {
        R(X, Y, 16, 16, '#8f897f');
        R(X, Y, 16, 5, '#c4beb0');
        R(X, Y + 5, 16, 1, '#6e6a62');
        R(X, Y + 12, 16, 4, '#6b675f');
        R(X + (tx % 2) * 8, Y + 6, 1, 6, '#777166');
        R(X, Y + 9, 16, 1, '#7b766b');
      } else if (t === T.ROAD) {
        R(X, Y, 16, 16, '#5a5e66');
        for (let k = 0; k < 7; k++)
          R(X + ri(0, 15), Y + ri(0, 15), ri(1, 2), 1, pk(['#50545b', '#63676e', '#4b4f55', '#6a6e74']));
        if (Math.random() < 0.07) {
          let cx = X + ri(2, 12),
            cy = Y + ri(2, 12);
          for (let k = 0; k < ri(3, 7); k++) {
            R(cx, cy, 1, 1, '#3d4046');
            cx += ri(0, 1);
            cy += ri(0, 1);
          }
        }
        if (Math.random() < 0.025) R(X + ri(1, 8), Y + ri(1, 8), ri(4, 7), ri(3, 5), '#4d5157');
      } else if (t === T.SIDE) {
        R(X, Y, 16, 16, '#cdbf9f');
        R(X, Y + 7, 16, 1, '#bfb08f');
        R(X + 7, Y, 1, 16, '#bfb08f');
        for (let k = 0; k < 3; k++) R(X + ri(0, 15), Y + ri(0, 15), 1, 1, '#b6a784');
      } else if (t === T.COBBLE) {
        R(X, Y, 16, 16, '#6d655a');
        for (let r = 0; r < 4; r++) {
          const off = (r % 2) * 3;
          for (let sx = -off; sx < 16; sx += 6)
            R(
              X + Math.max(0, sx + 1),
              Y + r * 4 + 1,
              Math.min(5, 16 - Math.max(0, sx + 1), sx + 6 - Math.max(0, sx + 1)),
              3,
              pk(['#9a8f80', '#8f8576', '#a29786', '#877d6f'])
            );
        }
      } else if (t === T.SAND) {
        R(X, Y, 16, 16, '#ead59f');
        for (let k = 0; k < 10; k++)
          R(X + ri(0, 15), Y + ri(0, 15), ri(1, 2), 1, pk(['#dcc48a', '#f2e2b4', '#d3b87c']));
        if (tiles[idx(tx, ty + 1)] === T.SEA) {
          R(X, Y + 11, 16, 5, '#f6efd6');
          R(X, Y + 13, 16, 3, '#fff');
        } else if (tiles[idx(tx, ty + 2)] === T.SEA) R(X, Y + 12, 16, 4, '#dfc78c');
      } else if (t === T.GRASS) {
        R(X, Y, 16, 16, '#6fae5f');
        for (let k = 0; k < 9; k++)
          R(X + ri(0, 15), Y + ri(0, 15), ri(1, 2), 1, pk(['#5f9e52', '#7dbb6a', '#66a858', '#82c070']));
        if (Math.random() < 0.05) R(X + ri(1, 13), Y + ri(1, 13), 1, 1, pk(['#fff', '#ffd166', '#ff9ac0']));
      } else if (t === T.PLAZA || t === T.WALL) {
        R(X, Y, 16, 16, '#d9c9a4');
        R(X, Y, 8, 8, '#d0bf99');
        R(X + 8, Y + 8, 8, 8, '#d0bf99');
        if (Math.random() < 0.1) R(X + ri(0, 12), Y + ri(0, 12), 3, 2, '#c8b88f');
      } else if (t === T.GARAGE) {
        R(X, Y, 16, 16, '#8a8c92');
        for (let k = 0; k < 3; k++) R(X + ri(0, 11), Y + ri(0, 11), ri(3, 5), ri(2, 4), 'rgba(20,15,25,.25)');
        R(X, Y + 15, 16, 1, '#6e7076');
      } else if (t === T.GAS || t === T.PUMP) {
        R(X, Y, 16, 16, '#a9a59b');
        R(X, Y + 7, 16, 1, '#c4bda5');
        if (Math.random() < 0.3) R(X + ri(0, 11), Y + ri(0, 11), ri(3, 5), ri(2, 4), 'rgba(20,15,25,.18)');
        if (t === T.PUMP) {
          R(X + 2, Y + 14, 12, 2, 'rgba(0,0,0,.3)');
          R(X + 3, Y + 1, 10, 13, '#d94a3a');
          R(X + 3, Y + 1, 10, 2, '#f0786a');
          R(X + 5, Y + 4, 6, 4, '#f4f0e0');
          R(X + 4, Y + 10, 8, 2, '#333');
        }
      } else if (t === T.BLDG) {
        drawB(g, tx, ty, X, Y);
      }
    }
  // curbs on sidewalks next to road
  for (let ty = 0; ty < MCH; ty++)
    for (let tx = 0; tx < MW; tx++) {
      const t = tiles[idx(tx, ty)];
      if (t !== T.SIDE && t !== T.COBBLE && t !== T.GARAGE && t !== T.GAS) continue;
      const X = tx * TS,
        Y = ty * TS;
      if (t === T.SIDE) {
        if (tileAt(tx, ty - 1) === T.ROAD) R(X, Y, 16, 1, '#efe4c6');
        if (tileAt(tx, ty + 1) === T.ROAD) R(X, Y + 15, 16, 1, '#efe4c6');
        if (tileAt(tx - 1, ty) === T.ROAD) R(X, Y, 1, 16, '#efe4c6');
        if (tileAt(tx + 1, ty) === T.ROAD) R(X + 15, Y, 1, 16, '#efe4c6');
      }
    }
  // shadows from buildings
  g.fillStyle = 'rgba(25,10,35,.27)';
  for (let ty = 0; ty < MCH; ty++)
    for (let tx = 0; tx < MW; tx++) {
      if (tiles[idx(tx, ty)] !== T.BLDG) continue;
      const X = tx * TS,
        Y = ty * TS;
      const s = tileAt(tx, ty + 1),
        e = tileAt(tx + 1, ty);
      if (s !== T.BLDG && s !== T.SEA) g.fillRect(X, Y + 16, 16, 5);
      if (e !== T.BLDG && e !== T.SEA) g.fillRect(X + 16, Y + 3, 4, 16);
    }
  // Lane markings: yellow dashed centre lines. Dashes are skipped inside junction areas.
  const rd = (x, y) => x >= 0 && y >= 0 && x < MW && y < MCH && tiles[idx(x, y)] === T.ROAD;
  const dash = (x, y, w, h) => R(x, y, w, h, '#c9b458');
  for (let i = 0; i <= BX; i++) {
    const cx = (i * P + 2) * TS - 1;
    for (let ty = 0; ty < MCH; ty++) {
      if (ty % P < 4) {
        const jj = Math.floor(ty / P);
        if (rd(i * P - 1, jj * P + 1) || rd(i * P + 4, jj * P + 1)) continue;
      }
      if (tiles[idx(i * P + 2, ty)] !== T.ROAD || tiles[idx(i * P + 1, ty)] !== T.ROAD) continue;
      dash(cx, ty * TS + 2, 2, 6);
      dash(cx, ty * TS + 10, 2, 5);
    }
  }
  for (let j = 0; j <= BY; j++) {
    const cy = (j * P + 2) * TS - 1;
    for (let tx = 0; tx < MW; tx++) {
      if (tx % P < 4) {
        const ii = Math.floor(tx / P);
        if (rd(ii * P + 1, j * P - 1) || rd(ii * P + 1, j * P + 4)) continue;
      }
      if (tiles[idx(tx, j * P + 2)] !== T.ROAD || tiles[idx(tx, j * P + 1)] !== T.ROAD) continue;
      dash(tx * TS + 2, cy, 6, 2);
      dash(tx * TS + 10, cy, 5, 2);
    }
  }
  // crosswalks
  for (let i = 0; i <= BX; i++)
    for (let j = 0; j <= BY; j++) {
      const x0 = i * P * TS,
        y0 = j * P * TS,
        zc = 'rgba(222,220,206,.72)';
      if (tileAt(i * P + 1, j * P + 1) !== T.ROAD) continue;
      const rN = j > 0 && tileAt(i * P + 1, j * P - 1) === T.ROAD,
        rS = j < BY && tileAt(i * P + 1, j * P + 4) === T.ROAD,
        rW = i > 0 && tileAt(i * P - 1, j * P + 1) === T.ROAD,
        rE = i < BX && tileAt(i * P + 4, j * P + 1) === T.ROAD;
      // only a real junction gets zebra stripes: a crossing needs a street on the other axis
      if (rN && (rW || rE)) for (let k = 0; k < 64; k += 5) R(x0 + k, y0 - 12, 3, 9, zc);
      if (rS && (rW || rE)) for (let k = 0; k < 64; k += 5) R(x0 + k, y0 + 64 + 3, 3, 9, zc);
      if (rW && (rN || rS)) for (let k = 0; k < 64; k += 5) R(x0 - 12, y0 + k, 9, 3, zc);
      if (rE && (rN || rS)) for (let k = 0; k < 64; k += 5) R(x0 + 64 + 3, y0 + k, 9, 3, zc);
    }
  // park bridges: a path that crosses a lake becomes a colonial stone bridge with a balustrade
  {
    const sea = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && tiles[idx(x, y)] === T.SEA,
      pl = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && tiles[idx(x, y)] === T.PLAZA;
    // Bridge deck type of a PLAZA tile: 1 = deck running east-west (water above and below), 2 = deck running
    // north-south (water left and right), 0 = not a bridge.
    const kind = (x, y) => {
      if (!pl(x, y)) return 0;
      const up = sea(x, y - 1) || sea(x, y - 2),
        dn = sea(x, y + 1) || sea(x, y + 2),
        lf = sea(x - 1, y) || sea(x - 2, y),
        rt = sea(x + 1, y) || sea(x + 2, y);
      if (up && dn && (sea(x, y - 1) || sea(x, y + 1))) return 1;
      if (lf && rt && (sea(x - 1, y) || sea(x + 1, y))) return 2;
      return 0;
    };
    const PAST = ['#5ec4b6', '#ff9ab8', '#ffd166', '#8ecae6'];
    for (let ty = 0; ty < MH; ty++)
      for (let tx = 0; tx < MW; tx++) {
        const k = kind(tx, ty);
        if (!k) continue;
        const X = tx * TS,
          Y = ty * TS;
        R(X, Y, 16, 16, '#e6d7b2');
        if (k === 1) {
          R(X, Y + 7, 16, 1, '#d3c297');
          R(X + 7, Y, 1, 16, '#d9c9a4');
        } else {
          R(X + 7, Y, 1, 16, '#d3c297');
          R(X, Y + 7, 16, 1, '#d9c9a4');
        }
        const wall = (x, y, w, h, horiz) => {
          R(x, y, w, h, '#f1e5c6');
          if (horiz) {
            R(x, y, w, 1, '#fffaf0');
            R(x, y + h - 1, w, 1, '#cdb98c');
            for (let i = 1; i < w; i += 3) R(x + i, y + 1, 1, h - 2, '#d8c79d');
          } else {
            R(x, y, 1, h, '#fffaf0');
            R(x + w - 1, y, 1, h, '#cdb98c');
            for (let i = 1; i < h; i += 3) R(x + 1, y + i, w - 2, 1, '#d8c79d');
          }
        };
        if (k === 1) {
          if (sea(tx, ty - 1)) {
            wall(X, Y, 16, 5, true);
          }
          if (sea(tx, ty + 1)) {
            wall(X, Y + 11, 16, 5, true);
            R(X, Y + 16, 16, 4, '#1f5f6b');
            R(X + 2, Y + 16, 5, 3, '#0f3d4a');
            R(X + 9, Y + 16, 5, 3, '#0f3d4a');
            R(X, Y + 19, 16, 1, '#2f8a96');
          }
          const e1 = kind(tx - 1, ty) !== 1,
            e2 = kind(tx + 1, ty) !== 1;
          for (const [on, px] of [
            [e1, X],
            [e2, X + 11]
          ])
            if (on) {
              const c = PAST[(tx + ty) % 4];
              if (sea(tx, ty - 1)) {
                R(px, Y - 3, 5, 8, '#cdb98c');
                R(px, Y - 3, 5, 3, c);
                R(px + 1, Y - 5, 3, 2, '#fff6dc');
              }
              if (sea(tx, ty + 1)) {
                R(px, Y + 11, 5, 8, '#cdb98c');
                R(px, Y + 11, 5, 3, c);
                R(px + 1, Y + 9, 3, 2, '#fff6dc');
              }
            }
        } else {
          if (sea(tx - 1, ty)) {
            wall(X, Y, 5, 16, false);
          }
          if (sea(tx + 1, ty)) {
            wall(X + 11, Y, 5, 16, false);
            R(X + 16, Y, 4, 16, '#1f5f6b');
            R(X + 16, Y + 2, 3, 5, '#0f3d4a');
            R(X + 16, Y + 9, 3, 5, '#0f3d4a');
            R(X + 19, Y, 1, 16, '#2f8a96');
          }
          const e1 = kind(tx, ty - 1) !== 2,
            e2 = kind(tx, ty + 1) !== 2;
          for (const [on, py] of [
            [e1, Y],
            [e2, Y + 11]
          ])
            if (on) {
              const c = PAST[(tx + ty) % 4];
              if (sea(tx - 1, ty)) {
                R(X - 3, py, 8, 5, '#cdb98c');
                R(X - 3, py, 3, 5, c);
                R(X - 5, py + 1, 2, 3, '#fff6dc');
              }
              if (sea(tx + 1, ty)) {
                R(X + 11, py, 8, 5, '#cdb98c');
                R(X + 16, py, 3, 5, c);
                R(X + 19, py + 1, 2, 3, '#fff6dc');
              }
            }
        }
      }
  }
  decor(g, R);
}
// Roof colour palettes, six roof styles; roofOf() picks the style and one colour from it.
const ROOFS = [
  ['#b85c3f', '#c4683f', '#a94f38', '#cf7a4a'],
  ['#9aa3a8', '#8a9aa6', '#a8553a', '#7a8c80', '#b9b09a'],
  ['#6f7378', '#82878c', '#9b9588', '#7a7f8a'],
  ['#e3b8a3', '#9fd0c8', '#f2d98a', '#e9a8b8', '#a9c4e8'],
  ['#d9604a', '#4aa3b8', '#e0b34a', '#8a5ac8', '#3f9a6a'],
  ['#7fae86', '#8fbf7a', '#6f9f7e']
];
/**
 * Picks the roof style and colour for a building lot, always the same for the same lot.
 * @param {number} li Lot number (index into LOTK).
 * @returns {[number, string]} [style 0..5, roof colour]. The style is the index into ROOFS and selects the texture in drawB.
 * Uses/changes: reads LOTK.
 */
function roofOf(li) {
  const st = (li * 5 + (LOTK[li] ? 0 : 2)) % 6,
    pal = ROOFS[st];
  return [st, pal[(li * 3 + 1) % pal.length]];
}
/**
 * Draws one building tile: roof texture by style, then the wall edge on sides that face outside the building
 * (a taller facade with windows on the south side, a thin shaded wall on the east side). Interior roof tiles get
 * random rooftop clutter (laundry lines, satellite dishes, boxes, plants...). Some south facades get a door or a neon sign.
 * @param {CanvasRenderingContext2D} g Target context (the world canvas).
 * @param {number} tx Tile column.
 * @param {number} ty Tile row.
 * @param {number} X Tile left edge in pixels (tx * TS).
 * @param {number} Y Tile top edge in pixels (ty * TS).
 * Uses/changes: reads lotId, LOTW, tileAt; may push neon signs to signs.
 */
function drawB(g, tx, ty, X, Y) {
  const R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const li = lotId[idx(tx, ty)],
    w = LOTW[li] || '#ddd',
    [st, rc] = roofOf(li),
    gx = tx * 16,
    gy = ty * 16;
  const nS = tileAt(tx, ty + 1) !== T.BLDG,
    nE = tileAt(tx + 1, ty) !== T.BLDG,
    nN = tileAt(tx, ty - 1) !== T.BLDG,
    nW = tileAt(tx - 1, ty) !== T.BLDG;
  // nN, nS, nW, nE = true when the neighbour on that side is not building. fh = height of the south facade and
  // fw = width of the east wall, in pixels, when those sides are exposed.
  const fh = nS ? 5 : 0,
    fw = nE ? 2 : 0;
  R(X, Y, 16, 16, rc);
  if (st === 0) {
    for (let k = 0; k < 16; k += 4) {
      R(X, Y + k, 16, 1, shade(rc, -30));
      const o = ((k / 4) % 2) * 4;
      for (let x = o; x < 16; x += 8) R(X + x, Y + k + 1, 4, 2, shade(rc, 16));
    }
  } else if (st === 1) {
    for (let x = 0; x < 16; x += 3) {
      R(X + x, Y, 1, 16, shade(rc, -20));
      R(X + x + 1, Y, 1, 16, shade(rc, 14));
    }
    if (Math.random() < 0.3) R(X + ri(0, 12), Y + ri(0, 12), ri(2, 4), ri(2, 4), '#a8553a');
  } else if (st === 2) {
    R(X, Y + 8, 16, 1, shade(rc, -14));
    R(X + 8, Y, 1, 16, shade(rc, -14));
    for (let k = 0; k < 2; k++)
      if (Math.random() < 0.5) R(X + ri(0, 10), Y + ri(0, 10), ri(3, 6), ri(2, 4), shade(rc, -18));
  } else if (st === 3) {
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++) R(X + a * 4, Y + b * 4, 4, 4, (a + b + tx + ty) & 1 ? shade(rc, -14) : shade(rc, 8));
  } else if (st === 4) {
    for (let y = 0; y < 16; y += 2)
      for (let x = 0; x < 16; x += 2) if (((gx + x + gy + y) >> 3) & 1) R(X + x, Y + y, 2, 2, shade(rc, -36));
  } else {
    for (let k = 0; k < 4; k++)
      R(X + ri(0, 12), Y + ri(0, 12), ri(3, 5), ri(3, 5), shade(rc, Math.random() < 0.5 ? -16 : 14));
    if (((tx + ty) & 3) === 0) {
      R(X + 2, Y + 2, 12, 5, '#6b4a2e');
      for (let x = 3; x < 14; x += 3) R(X + x, Y + 3, 2, 3, '#4a9a4a');
    }
  }
  if (nN) R(X, Y, 16 - fw, 2, w);
  if (nW) R(X, Y, 2, 16 - fh, w);
  if (nS) {
    R(X, Y + 16 - fh - 2, 16 - fw, 2, w);
    R(X, Y + 16 - 5, 16, 5, shade(w, -14));
    for (let k = 2; k < 14; k += 5) {
      R(X + k, Y + 16 - 4, 2, 3, '#3a3548');
      R(X + k, Y + 16 - 4, 2, 1, shade(w, -45));
    }
    if (Math.random() < 0.18) {
      R(X + 6, Y + 16 - 5, 3, 5, '#5a3b2b');
    }
    if (Math.random() < 0.12 && (tileAt(tx, ty + 1) === T.SIDE || tileAt(tx, ty + 1) === T.ROAD)) {
      const c = pk(NEON);
      signs.push({x: X + 3 + ri(0, 3), y: Y + 16 - 5, w: ri(7, 10), h: 4, c});
    }
  }
  if (nE) {
    R(X + 16 - fw - 2, Y, 2, 16 - fh, w);
    R(X + 16 - fw, Y, fw, 16, shade(w, -34));
  }
  // Tile with building on all four sides: pick at most one rooftop item by a single random roll
  // (each range of r is one item; about 56 percent of interior tiles get one).
  if (!nN && !nS && !nW && !nE) {
    const r = Math.random(),
      sh = 'rgba(0,0,0,.22)';
    if (r < 0.06) {
      const tc = pk(['#c9ccd0', '#3f78c8', '#2a2a2e', '#e8e0c8']);
      R(X + 6, Y + 9, 8, 6, sh);
      R(X + 4, Y + 4, 8, 7, tc);
      R(X + 4, Y + 4, 8, 2, shade(tc, 30));
      R(X + 4, Y + 10, 8, 1, shade(tc, -40));
      R(X + 5, Y + 11, 1, 3, '#555');
      R(X + 10, Y + 11, 1, 3, '#555');
      R(X + 6, Y + 3, 4, 1, '#9aa');
    } else if (r < 0.11) {
      R(X + 8, Y + 2, 1, 11, '#444');
      R(X + 5, Y + 3, 7, 1, '#444');
      R(X + 6, Y + 6, 5, 1, '#444');
      R(X + 4, Y + 9, 9, 1, '#444');
      R(X + 9, Y + 12, 3, 3, sh);
    } else if (r < 0.15) {
      R(X + 6, Y + 9, 8, 6, sh);
      g.fillStyle = '#e8e8e8';
      g.beginPath();
      g.arc(X + 8, Y + 7, 4.5, 0, 7);
      g.fill();
      g.fillStyle = '#b8b8b8';
      g.beginPath();
      g.arc(X + 8, Y + 7, 2.5, 0, 7);
      g.fill();
      R(X + 8, Y + 7, 5, 1, '#555');
    } else if (r < 0.22) {
      R(X, Y + 5, 1, 8, '#555');
      R(X + 15, Y + 5, 1, 8, '#555');
      R(X, Y + 6, 16, 1, '#ddd');
      for (let q = 0; q < 4; q++) {
        const c = pk(['#ff7aa2', '#ffd166', '#7ad', '#fff', '#9be3c4', '#e8453c']);
        R(X + 1 + q * 4, Y + 7, 3, 2 + ri(1, 4), c);
      }
    } else if (r < 0.26) {
      R(X + 3, Y + 4, 10, 8, '#1f3a5c');
      R(X + 3, Y + 7, 10, 1, '#4a6a8c');
      R(X + 8, Y + 4, 1, 8, '#4a6a8c');
      R(X + 4, Y + 5, 2, 1, '#8fb4d8');
      R(X + 4, Y + 12, 10, 1, sh);
    } else if (r < 0.31) {
      R(X + 6, Y + 5, 9, 10, sh);
      R(X + 4, Y + 4, 8, 8, shade(w, -8));
      R(X + 4, Y + 3, 8, 2, shade(w, 16));
      R(X + 7, Y + 8, 3, 4, '#5a3b2b');
      R(X + 5, Y + 6, 2, 2, '#8ab4d8');
    } else if (r < 0.36) {
      R(X + 4, Y + 5, 8, 6, '#555');
      R(X + 5, Y + 6, 6, 4, '#8ab4d8');
      R(X + 5, Y + 6, 2, 1, '#d4ecf8');
    } else if (r < 0.42) {
      const pc = pk(['#3f8f4a', '#4aa35a', '#2f7d52']);
      for (let q = 0; q < 2; q++) {
        R(X + 2 + q * 8, Y + 10, 5, 4, '#b85c3f');
        R(X + 1 + q * 8, Y + 5, 7, 6, pc);
        R(X + 3 + q * 8, Y + 4, 3, 2, pk(['#ff7aa2', '#ffd166', '#fff']));
      }
    } else if (r < 0.46) {
      R(X + 3, Y + 7, 10, 7, '#8a5a3a');
      R(X + 3, Y + 6, 10, 2, '#c9a24a');
      for (let q = 0; q < 3; q++) R(X + 5 + q * 3, Y + 9, 2, 2, '#2a1b2d');
      R(X + 13, Y + 13, 2, 2, '#ddd');
    } else if (r < 0.49) {
      const c = pk(NEON);
      R(X + 2, Y + 3, 12, 6, '#222');
      R(X + 3, Y + 4, 10, 4, shade(c, -30));
      R(X + 4, Y + 5, 8, 2, '#fff');
      R(X + 4, Y + 9, 1, 5, '#555');
      R(X + 11, Y + 9, 1, 5, '#555');
      signs.push({x: X + 2, y: Y + 3, w: 12, h: 6, c});
    } else if (r < 0.53) {
      R(X + 7, Y + 2, 1, 8, '#555');
      R(X + 5, Y + 2, 5, 1, '#555');
    } else if (r < 0.56) {
      for (let q = 0; q < 12; q += 2) R(X + 2 + q, Y + 8, 2, 1, pk(['#fff', '#ff7aa2', '#ffd166', '#7ad']));
    }
  }
}
/**
 * Draws the details on top of the base world: courtyards, landmark art for each special block (Capitolio, hotels,
 * fort, plazas, stadium, market, park, garage, gas stations), beach umbrellas and the beach bar, the details of the
 * big parks, superblock roofs, then palm trunks, unlit neon boards and the palm sprites.
 * @param {CanvasRenderingContext2D} g Context of the world canvas.
 * @param {function(number,number,number,number,string):void} R Fills a rectangle: R(x, y, w, h, colour).
 * Uses/changes: reads SP, PARKS, megas, BEACHES, palms, signs; creates palmSpr and palmSh; draws to g.
 */
function decor(g, R) {
  // Same as the global pk().
  const pk2 = a => a[Math.floor(Math.random() * a.length)];
  const label = (t, cx, cy, col) => {
    g.font = 'bold 7px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,.65)';
    g.fillText(t, cx + 1, cy + 1);
    g.fillStyle = col || '#2a1b2d';
    g.fillText(t, cx, cy);
  };
  const circ = (x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  // Per block: landmark art by SP kind, or an optional courtyard in ordinary blocks.
  for (let by = 0; by < BY; by++)
    for (let bx = 0; bx < BX; bx++) {
      const sp = SP[bx + ',' + by],
        o = blockO(bx, by),
        cx = o.x + 80,
        cy = o.y + 80;
      if (!sp && SUPERUSED[bx + ',' + by]) continue;
      if (!sp) {
        // patios in untouched quadrants
        for (let q = 0; q < 4; q++) {
          const qx = q & 1,
            qy = q >> 1;
          let full = true;
          for (let ly = 0; ly < 4; ly++)
            for (let lx = 0; lx < 4; lx++)
              if (tileAt(bx * P + 4 + 1 + qx * 4 + lx, by * P + 4 + 1 + qy * 4 + ly) !== T.BLDG) full = false;
          if (full && Math.random() < 0.4) {
            const px = o.x + (2 + qx * 4) * TS,
              py = o.y + (2 + qy * 4) * TS;
            const w = LOTW[(by * BX + bx) * 4 + q];
            R(px, py, 32, 32, shade(w, -60));
            R(px + 2, py + 2, 28, 28, '#6aa07a');
            R(px + 2, py + 2, 28, 2, '#4f8560');
            circ(px + 16, py + 16, 5, '#3f7d52');
            circ(px + 16, py + 16, 2, '#8bd09a');
            if (Math.random() < 0.5) R(px + 6, py + 22, 5, 3, '#e0b074');
          }
        }
        continue;
      }
      if (sp.k === 'capitolio') {
        circ(cx, cy, 32, '#b9b4a6');
        circ(cx, cy, 28, '#d8d3c5');
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI) / 6;
          g.strokeStyle = '#bdb8aa';
          g.beginPath();
          g.moveTo(cx, cy);
          g.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
          g.stroke();
        }
        circ(cx, cy, 12, '#ece8dc');
        circ(cx, cy, 5, '#fff9e6');
        R(cx - 62, cy + 36, 124, 5, '#c9c4b6');
        label(sp.n, cx, cy + 50, '#5a3b2b');
      } else if (sp.k === 'hotel') {
        R(cx - 30, cy - 26, 60, 44, '#7fc7d9');
        R(cx - 28, cy - 24, 56, 40, '#58b3cc');
        for (let k = 0; k < 4; k++) addDeco(cx - 36 + k * 24, cy - 34);
        label(sp.n, cx, cy + 32, '#7a2e4a');
      } else if (sp.k === 'fort') {
        for (let k = 0; k < 8; k++) {
          R(o.x + 16 + k * 16, o.y + 16, 8, 4, '#8f8268');
          R(o.x + 16 + k * 16, o.y + 16 + 7 * 16 + 8, 8, 4, '#8f8268');
        }
        circ(cx, cy, 20, '#8f8268');
        circ(cx, cy, 14, '#b3a68a');
        label('CASTILLO', cx, cy - 2);
        label('PUNTA', cx, cy + 7);
      } else if (sp.k === 'grand') {
        R(cx - 40, cy - 8, 80, 16, shade('#7dc0b2', -25));
        label(sp.n, cx, cy, '#fff6d8');
      } else if (sp.k === 'plaza') {
        circ(cx, cy, 19, '#9a927f');
        circ(cx, cy, 16, '#c4bca8');
        circ(cx, cy, 13, '#5fd0e0');
        circ(cx, cy, 9, '#8be3ee');
        circ(cx, cy, 3, '#fff');
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + 0.7;
          R(cx + Math.cos(a) * 34 - 5, cy + Math.sin(a) * 34 - 2, 10, 4, '#8a5a3a');
          R(cx + Math.cos(a) * 34 - 5, cy + Math.sin(a) * 34 - 2, 10, 1, '#b07a52');
        }
        for (let k = 0; k < 14; k++)
          R(o.x + ri(18, 126), o.y + ri(18, 126), 2, 2, pk(['#ff7aa2', '#ffd166', '#fff', '#9be3c4']));
        label(sp.n, cx, o.y + 148, '#5a4a30');
      } else if (sp.k === 'stadium') {
        g.fillStyle = '#c0603f';
        g.beginPath();
        g.ellipse(cx, cy, 56, 46, 0, 0, 7);
        g.fill();
        g.fillStyle = '#4f9a5a';
        g.beginPath();
        g.ellipse(cx, cy, 45, 35, 0, 0, 7);
        g.fill();
        for (let k = -40; k < 40; k += 10) R(cx + k, cy - 28, 5, 56, 'rgba(255,255,255,.08)');
        g.strokeStyle = '#e8f0e0';
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(cx, cy, 38, 28, 0, 0, 7);
        g.stroke();
        R(cx, cy - 28, 1, 56, '#e8f0e0');
        circ(cx, cy, 7, 'rgba(255,255,255,.35)');
        label(sp.n, cx, o.y + 150, '#35505a');
      } else if (sp.k === 'market') {
        for (let k = 0; k < 30; k++)
          R(o.x + ri(18, 126), o.y + ri(18, 126), 3, 2, pk(['#ff7aa2', '#ffd166', '#7dd3fc', '#9be3c4', '#f87171']));
        label(sp.n, cx, o.y + 148, '#7a2e4a');
      } else if (sp.k === 'park') {
        for (let k = 0; k < 10; k++) R(o.x + ri(54, 100), o.y + ri(54, 100), 3, 2, '#3f9a5a');
        for (let k = 0; k < 4; k++) R(o.x + ri(54, 100), o.y + ri(54, 100), 1, 1, '#ffb6d5');
        label(sp.n, cx, o.y + 148, '#2f5a3a');
      } else if (sp.k === 'garage') {
        const gx = o.x + 2 * TS,
          gy = o.y + 6 * TS;
        R(gx, gy, 96, 2, '#ffd166');
        R(gx, gy + 8, 2, 56, '#ffd166');
        R(gx + 94, gy + 8, 2, 56, '#ffd166');
        for (let k = 0; k < 96; k += 12) {
          R(gx + k, gy + 60, 6, 4, '#ffd166');
          R(gx + k + 6, gy + 60, 6, 4, '#222');
        }
        R(gx + 8, gy + 8, 26, 14, '#d9534a');
        R(gx + 8, gy + 8, 26, 3, '#ef8a80');
        R(gx + 10, gy + 13, 8, 6, '#444');
        R(gx + 62, gy + 10, 28, 6, '#6b6f78');
        R(gx + 66, gy + 8, 4, 10, '#e0a040');
        R(gx + 78, gy + 8, 4, 10, '#e0a040');
        R(gx + 40, gy + 22, 16, 22, 'rgba(20,15,25,.3)');
        R(gx + 10, gy - 8, 76, 8, '#2a1b2d');
        R(gx + 11, gy - 7, 74, 6, '#ff7aa2');
        label('TALLER DE CHICHO', gx + 48, gy - 4, '#2a1b2d');
        signs.push({x: gx + 10, y: gy - 8, w: 76, h: 8, c: '#ff4fa3', big: 1});
      } else if (sp.k === 'chop') {
        // The desguace: a scrap yard with a hazard-striped frame, rusty car shells, tyre stacks and a crane, under a neon sign.
        const gx = o.x + 2 * TS,
          gy = o.y + 6 * TS;
        R(gx, gy, 96, 2, '#ff9f1c');
        R(gx, gy + 8, 2, 56, '#ff9f1c');
        R(gx + 94, gy + 8, 2, 56, '#ff9f1c');
        for (let k = 0; k < 96; k += 12) {
          R(gx + k, gy + 60, 6, 4, '#ff9f1c');
          R(gx + k + 6, gy + 60, 6, 4, '#222');
        }
        // wrecks: a stripped car body (no wheels) and a flattened one
        R(gx + 6, gy + 10, 28, 13, '#6f4a3a');
        R(gx + 6, gy + 10, 28, 3, '#8d6350');
        R(gx + 12, gy + 14, 12, 6, '#2c2c34');
        R(gx + 40, gy + 12, 24, 9, '#4f5a63');
        R(gx + 40, gy + 12, 24, 2, '#6c7882');
        // tyre stack
        for (let k = 0; k < 3; k++) {
          R(gx + 72, gy + 8 + k * 5, 10, 4, '#1c1c20');
          R(gx + 74, gy + 9 + k * 5, 6, 2, '#44444c');
        }
        // crane arm with hook
        R(gx + 84, gy + 6, 3, 30, '#c9a23a');
        R(gx + 58, gy + 6, 28, 3, '#c9a23a');
        R(gx + 60, gy + 9, 1, 10, '#222');
        R(gx + 58, gy + 19, 5, 3, '#222');
        R(gx + 24, gy + 30, 50, 12, 'rgba(20,15,25,.28)');
        R(gx + 10, gy - 8, 76, 8, '#2a1b2d');
        R(gx + 11, gy - 7, 74, 6, '#ff9f1c');
        label('DESGUACE', gx + 48, gy - 4, '#2a1b2d');
        signs.push({x: gx + 10, y: gy - 8, w: 76, h: 8, c: '#ff9f1c', big: 1});
      } else if (sp.k === 'gas') {
        const px = (bx * P + 4 + 1) * TS,
          py = (by * P + 4) * TS;
        R(px, py + 2, 4, 4, '#c93a3a');
        R(px - 4, py + 8, 12, 1, '#222');
        R(px + 1, py + 6, 2, 10, '#444');
        R(px - 8, py - 2, 20, 10, '#222');
        R(px - 7, py - 1, 18, 8, '#ffd166');
        label('GAS', px + 2, py + 3, '#7a1d1d');
        signs.push({x: px - 8, y: py - 2, w: 20, h: 10, c: '#ffe14d', big: 1});
      }
    }
  // Beach: umbrellas with towels, a pair of posts with a white strip, the beach name, and on the first beach a bar ("chiringuito").
  BEACHES.forEach((b, bi) => {
    const rr = mulberry(900 + bi);
    for (let k = 0; k < 18; k++) {
      const tx = Math.floor(b.x0 + 3 + rr() * (b.x1 - b.x0 - 6)),
        ty = MCH + 1 + Math.floor(rr() * 2);
      if (tiles[idx(tx, ty)] !== T.SAND || tiles[idx(tx, ty + 2)] !== T.SAND) continue;
      if (bi === 0 && Math.abs(tx - (b.x0 + b.x1) / 2) < 5) continue;
      const X = tx * TS,
        Y = ty * TS,
        c1 = pk2(['#e8453c', '#f2c14e', '#3aa0d8', '#9b6bd0', '#ff7aa2']);
      R(X + 7, Y + 4, 2, 14, '#6b5a42');
      circ(X + 8, Y + 4, 9, c1);
      R(X + 2, Y + 2, 12, 2, '#fff');
      R(X - 2, Y + 20, 14, 6, pk2(['#fff', '#ff9ac0', '#7bd8e8']));
      R(X - 2, Y + 20, 14, 1, 'rgba(0,0,0,.2)');
      R(X + 14, Y + 22, 8, 5, pk2(['#ffd166', '#c33', '#4a7']));
    }
    const vx = Math.floor(b.x0 + (b.x1 - b.x0) * 0.75) * TS,
      vy = (MCH + 2) * TS;
    R(vx, vy, 2, 18, '#6b5a42');
    R(vx + 30, vy, 2, 18, '#6b5a42');
    R(vx, vy + 2, 32, 8, 'rgba(255,255,255,.55)');
    if (bi === 0) {
      const cx = ((b.x0 + b.x1) / 2) * TS;
      R(cx - 34, (MCH + 0.3) * TS, 68, 28, '#8a5a3a');
      R(cx - 38, (MCH - 0.2) * TS, 76, 10, '#c9a24a');
      R(cx - 38, (MCH + 0.6) * TS - 4, 76, 3, '#a8832f');
      R(cx - 26, (MCH + 1) * TS, 52, 8, '#5a3a22');
      R(cx - 28, (MCH + 0.5) * TS, 56, 2, '#ffd166');
      label('CHIRINGUITO', cx, (MCH + 2.1) * TS + 2, '#5a3a22');
    }
    label(b.name.toUpperCase(), ((b.x0 + b.x1) / 2) * TS, (MCH + 4.3) * TS, '#8a6f3a');
  });
  // Park details by kind (plaza, forest, lake, botanic, river, lovers, sports): fountains, benches, flower beds, lamps, name.
  PARKS.forEach(pk => {
    const px = (pk.xm + 1) * TS,
      py = (pk.ym + 1) * TS,
      KD = pk.kind;
    if (KD === 'plaza') {
      circ(px, py, 19, '#9a927f');
      circ(px, py, 16, '#c4bca8');
      circ(px, py, 12, '#5fd0e0');
      circ(px, py, 8, '#8be3ee');
      circ(px, py, 3, '#fff');
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + 0.7;
        R(px + Math.cos(a) * 30 - 5, py + Math.sin(a) * 30 - 2, 10, 4, '#8a5a3a');
        R(px + Math.cos(a) * 30 - 5, py + Math.sin(a) * 30 - 2, 10, 1, '#b07a52');
      }
    }
    {
      const x0 = pk.x0,
        y0 = pk.y0,
        x1 = pk.x1,
        y1 = pk.y1,
        tt = (x, y) => (x >= 0 && y >= 0 && x < MW && y < MH ? tiles[idx(x, y)] : -1),
        each = f => {
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f(x, y, tiles[idx(x, y)]);
        };
      if (KD === 'forest') {
        each((x, y, t) => {
          if (t !== T.GRASS) return;
          if ((x * 7 + y * 13) % 9 < 2) R(x * TS, y * TS, 16, 16, 'rgba(15,70,40,.22)');
          if (Math.random() < 0.035) {
            const X = x * TS + ri(1, 9),
              Y = y * TS + ri(1, 11);
            R(X, Y, 7, 3, '#6b4a2a');
            R(X, Y, 7, 1, '#8a6a42');
            R(X + 6, Y, 1, 3, '#d9b98a');
          }
          if (Math.random() < 0.03) {
            const X = x * TS + ri(2, 12),
              Y = y * TS + ri(2, 12);
            R(X, Y + 2, 1, 2, '#eee');
            R(X - 1, Y, 3, 2, '#d9453c');
          }
          if (Math.random() < 0.05) {
            R(x * TS + ri(0, 14), y * TS + ri(0, 14), 2, 2, '#2f6a3f');
          }
        });
        circ(px, py, 13, '#7a6a4a');
        circ(px, py, 10, '#3a2a22');
        circ(px, py, 5, '#ff9f1c');
        circ(px, py, 2, '#ffe27a');
        [
          [-20, -2],
          [14, -3],
          [-3, -18],
          [-3, 12]
        ].forEach(([dx, dy], k) => {
          R(px + dx, py + dy, k < 2 ? 7 : 3, k < 2 ? 3 : 7, '#8a5a3a');
          R(px + dx, py + dy, k < 2 ? 7 : 1, k < 2 ? 1 : 7, '#b07a52');
        });
      } else if (KD === 'lake') {
        for (let k = 0; k < 4; k++) {
          const a = k * 1.7 + 0.6,
            bx = (pk.cx + Math.cos(a) * pk.rx * 0.45) * TS,
            by = (pk.cy + Math.sin(a) * pk.ry * 0.45) * TS;
          R(bx - 6, by - 2, 12, 5, '#7a4a2a');
          R(bx - 6, by - 2, 12, 1, '#c9a24a');
          R(bx - 4, by - 1, 8, 2, '#a8743c');
          R(bx - 1, by - 6, 1, 5, '#c9a24a');
          R(bx - 2, by - 6, 4, 1, '#c9a24a');
        }
        each((x, y, t) => {
          if (t === T.SEA && Math.random() < 0.05) {
            const X = x * TS + ri(1, 12),
              Y = y * TS + ri(1, 12);
            circ(X, Y, 3, '#3f9a5a');
            R(X + 1, Y - 1, 1, 1, '#ffb3d9');
          }
        });
        each((x, y, t) => {
          if (t === T.PLAZA && (x + y) % 11 === 0 && (tt(x, y - 1) === T.GRASS || tt(x, y + 1) === T.GRASS)) {
            R(x * TS + 7, y * TS - 2, 2, 10, '#3a3a3a');
            circ(x * TS + 8, y * TS - 3, 3, '#ffe9a8');
          }
        });
      } else if (KD === 'botanic') {
        const xm = pk.xm,
          ym = pk.ym,
          PAL = [
            ['#ff7aa2', '#ffd166'],
            ['#c9a0dc', '#fff'],
            ['#e8453c', '#ffd166'],
            ['#7bd8e8', '#ff9ac0']
          ];
        [
          [x0 + 2, x0 > 0 ? xm - 3 : 0, y0 + 2, ym - 2],
          [xm + 5, x1 - 2, y0 + 2, ym - 2],
          [x0 + 2, xm - 3, ym + 4, y1 - 2],
          [xm + 5, x1 - 2, ym + 4, y1 - 2]
        ].forEach(([ax, bx, ay, by], qi) => {
          if (bx - ax < 2 || by - ay < 2) return;
          for (let y = ay; y <= by; y++)
            for (let x = ax; x <= bx; x++) {
              if (tt(x, y) !== T.GRASS) continue;
              const X = x * TS,
                Y = y * TS,
                edge = x === ax || x === bx || y === ay || y === by;
              if (edge) {
                R(X, Y, 16, 16, '#2f7d4f');
                R(X + 1, Y + 1, 14, 14, '#3f9a5a');
                for (let k = 0; k < 5; k++) R(X + ri(1, 13), Y + ri(1, 13), 2, 2, '#5fb675');
              } else {
                R(X, Y, 16, 16, '#6b4a2a');
                for (let r = 0; r < 2; r++)
                  for (let c = 0; c < 3; c++) {
                    const col = PAL[qi][(r + c) % 2];
                    R(X + 2 + c * 5, Y + 3 + r * 7, 3, 3, col);
                    R(X + 3 + c * 5, Y + 2 + r * 7, 1, 1, '#3f9a5a');
                  }
              }
            }
        });
        const X = (xm - 1) * TS,
          Y = ym * TS;
        R(X - 2, Y - 2, 68, 36, '#d8d2c0');
        R(X, Y, 64, 32, '#a9dcdc');
        for (let k = 0; k <= 8; k++) R(X + k * 8, Y, 1, 32, '#e8f8f6');
        for (let k = 0; k <= 4; k++) R(X, Y + k * 8, 64, 1, '#e8f8f6');
        R(X, Y, 64, 2, '#f4fffe');
        R(X, Y + 26, 64, 6, '#6fb3b3');
        for (let k = 0; k < 5; k++) {
          circ(X + 8 + k * 12, Y + 17, 4, '#2f7d4f');
          circ(X + 8 + k * 12, Y + 17, 2, '#5fb675');
        }
        R(X + 26, Y, 12, 6, '#cfeeee');
      } else if (KD === 'palace') {
        // Palacio de la Unidad: striped lawns, hedges along the avenue, a plastered wall, the palace with columns and a dome.
        const xc = pk.xc,
          B = pk.bld;
        each((x, y, t) => {
          const X = x * TS,
            Y = y * TS;
          if (t === T.GRASS) {
            if ((x + y) % 2) R(X, Y, 16, 16, 'rgba(255,255,255,.07)');
            if (y >= y0 + 12 && (x === xc - 4 || x === xc + 4)) {
              R(X + 3, Y, 10, 16, '#2f6a3f');
              R(X + 3, Y, 10, 2, '#4f9a5a');
            }
          } else if (t === T.WALL && !(x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1)) {
            R(X, Y, 16, 16, '#d8c9a0');
            R(X, Y, 16, 5, '#f1e6c4');
            R(X, Y + 11, 16, 5, '#b9a878');
            if ((x + y) % 4 === 0) R(X + 6, Y + 5, 4, 6, '#c8b88a');
          }
        });
        // gate pillars with gold caps
        [xc - 4, xc + 4].forEach(x => {
          R(x * TS, y1 * TS - 6, 16, 22, '#efe3c0');
          R(x * TS + 2, y1 * TS - 8, 12, 4, '#e0b030');
        });
        const X0 = B.x0 * TS,
          Y0 = B.y0 * TS,
          BW = (B.x1 - B.x0 + 1) * TS,
          BH = (B.y1 - B.y0 + 1) * TS;
        R(X0 - 3, Y0 - 3, BW + 6, BH + 8, 'rgba(30,20,10,.28)');
        R(X0 - 2, Y0 - 2, BW + 4, BH + 4, '#cfc7b0');
        R(X0, Y0, BW, BH - 26, '#e9e2cf');
        for (let k = 0; k < 9; k++) R(X0 + 4 + k * 34, Y0 + 4, 28, BH - 34, k % 2 ? '#e3dcc6' : '#efe9d8');
        R(X0, Y0 + BH - 26, BW, 26, '#f6f1e2');
        for (let x = X0 + 6; x < X0 + BW - 6; x += 14) {
          R(x, Y0 + BH - 24, 5, 24, '#d9d1ba');
          R(x + 5, Y0 + BH - 22, 1, 22, '#b5ad96');
        }
        for (let x = X0 + 14; x < X0 + BW - 14; x += 14) R(x, Y0 + BH - 18, 4, 7, '#35566e');
        R(X0, Y0 + BH - 28, BW, 3, '#b5ad96');
        const cx = X0 + BW / 2;
        R(cx - 30, Y0 + BH - 44, 60, 20, '#fbf7ea');
        R(cx - 30, Y0 + BH - 28, 60, 3, '#8a8470');
        circ(cx, Y0 + 40, 26, '#cfc7b0');
        circ(cx, Y0 + 40, 22, '#d9b45a');
        circ(cx, Y0 + 40, 16, '#f0d27a');
        circ(cx, Y0 + 40, 5, '#fff4c0');
        R(cx - 1, Y0 + 8, 2, 14, '#8a8470');
        R(cx + 1, Y0 + 8, 12, 4, '#2ec4b6');
        R(cx + 1, Y0 + 12, 12, 2, '#fff');
        R(cx + 1, Y0 + 14, 12, 3, '#ffd166');
        // coat of arms on the pediment: a gold disc on a teal band
        R(cx - 24, Y0 + BH - 38, 48, 3, '#2ec4b6');
        circ(cx, Y0 + BH - 34, 6, '#d9b45a');
        circ(cx, Y0 + BH - 34, 3, '#fff4c0');
        // flagpoles on the forecourt
        [xc - 9, xc + 9].forEach(x => {
          const fx = x * TS + 7,
            fy = (y0 + 10) * TS;
          R(fx, fy - 10, 2, 26, '#8a8470');
          R(fx + 2, fy - 10, 14, 4, '#2ec4b6');
          R(fx + 2, fy - 6, 14, 2, '#fff');
          R(fx + 2, fy - 4, 14, 4, '#ffd166');
        });
        label('PALACIO DE LA UNIDAD', cx, (y0 + 8.4) * TS + 12, '#6a5a2a');
      } else if (KD === 'river') {
        each((x, y, t) => {
          if (t === T.GRASS && (tt(x - 1, y) === T.SEA || tt(x + 1, y) === T.SEA)) {
            for (let k = 0; k < 3; k++) {
              const X = x * TS + ri(0, 14),
                Y = y * TS + ri(0, 10);
              R(X, Y, 1, 5, '#5a8a3a');
              R(X + 1, Y + 1, 1, 4, '#6fa04a');
              if (k === 0) R(X, Y - 1, 2, 2, '#8a5a3a');
            }
          } else if (t === T.GRASS && Math.random() < 0.02) {
            const X = x * TS + ri(1, 11),
              Y = y * TS + ri(1, 11);
            R(X, Y, 5, 3, '#9aa0a5');
            R(X + 1, Y, 3, 1, '#c7ccd0');
          } else if (t === T.SEA && Math.random() < 0.07) {
            R(x * TS + ri(1, 12), y * TS + ri(5, 12), 5, 1, 'rgba(255,255,255,.55)');
          }
        });
      } else if (KD === 'lovers') {
        each((x, y, t) => {
          if (
            t === T.GRASS &&
            (tt(x - 1, y) === T.SEA || tt(x + 1, y) === T.SEA || tt(x, y - 1) === T.SEA || tt(x, y + 1) === T.SEA)
          ) {
            for (let k = 0; k < 5; k++) {
              const X = x * TS + ri(1, 12),
                Y = y * TS + ri(1, 12),
                c = pk2(['#ff4f8a', '#ff9ac0', '#e8453c', '#fff']);
              R(X, Y, 3, 3, c);
              R(X + 1, Y - 1, 1, 1, '#3f9a5a');
            }
          } else if (t === T.SEA && Math.random() < 0.06) R(x * TS + ri(2, 12), y * TS + ri(2, 12), 3, 2, '#ff9ac0');
          else if (t === T.PLAZA && Math.random() < 0.03) {
            const X = x * TS + ri(1, 10),
              Y = y * TS + ri(1, 12);
            R(X, Y, 2, 2, '#ff9ac0');
          }
        });
        each((x, y, t) => {
          if (t === T.GRASS && tt(x, y + 1) === T.SEA && (x * 3 + y) % 5 === 0) {
            R(x * TS + 1, y * TS + 9, 6, 3, '#8a5a3a');
            R(x * TS + 9, y * TS + 9, 6, 3, '#8a5a3a');
            R(x * TS + 1, y * TS + 9, 6, 1, '#ff7aa2');
            R(x * TS + 9, y * TS + 9, 6, 1, '#ff7aa2');
          }
        });
      } else if (KD === 'zoo') {
        // Pens: ground colour per animal, a fence on the WALL ring, the animals, and a name board above each pen.
        const GROUND = {elephant: '#cdb67f', giraffe: '#b9c26a', flamingo: '#8fcf8a', monkey: '#4f9a62'};
        const NAMEB = {elephant: 'ELEFANTE', giraffe: 'JIRAFA', flamingo: 'FLAMENCOS', monkey: 'MONOS'};
        const grey = '#8d939a';
        for (const pen of pk.pens || []) {
          for (let y = pen.y0; y <= pen.y1; y++)
            for (let x = pen.x0; x <= pen.x1; x++) {
              const X = x * TS,
                Y = y * TS,
                ring = x === pen.x0 || x === pen.x1 || y === pen.y0 || y === pen.y1;
              if (ring) {
                // fence: green ground, iron bars and a rail
                R(X, Y, 16, 16, '#6fae5f');
                R(X, Y + 3, 16, 1, '#8b9097');
                R(X, Y + 12, 16, 1, '#6b7078');
                for (let k = 0; k < 4; k++) R(X + 1 + k * 4, Y + 1, 1, 14, '#4a4f55');
              } else {
                R(X, Y, 16, 16, GROUND[pen.animal]);
                for (let k = 0; k < 6; k++) R(X + ri(0, 14), Y + ri(0, 14), ri(1, 2), 1, 'rgba(0,0,0,.12)');
              }
            }
          const cx = ((pen.x0 + pen.x1 + 1) / 2) * TS,
            cy = ((pen.y0 + pen.y1 + 1) / 2) * TS;
          label(NAMEB[pen.animal], cx, (pen.y0 - 0.4) * TS, '#2a1b2d');
          // the animals are not painted here: they walk around the pen (see 26a-zoo-animals.js)
          {
            // a pond in every pen: flamingos wade in it, the elephant drinks and sprays, the giraffe drinks, the monkeys splash
            const pd = zooPond(pen);
            circ(pd.x, pd.y, pd.r, '#5fb3c9');
            circ(pd.x, pd.y, pd.r - 4, '#7cd0e0');
            // the fence is painted again over the pond, so the pond lies behind the posts
            for (let y = pen.y0; y <= pen.y1; y++)
              for (let x = pen.x0; x <= pen.x1; x++)
                if (x === pen.x0 || x === pen.x1 || y === pen.y0 || y === pen.y1) {
                  const X = x * TS,
                    Y = y * TS;
                  R(X, Y, 16, 16, '#6fae5f');
                  R(X, Y + 3, 16, 1, '#8b9097');
                  R(X, Y + 12, 16, 1, '#6b7078');
                  for (let k = 0; k < 4; k++) R(X + 1 + k * 4, Y + 1, 1, 14, '#4a4f55');
                }
          }
          if (pen.animal === 'giraffe') {
            // two tall trees whose leaves the giraffe can reach
            for (const tr of zooTrees(pen)) {
              R(tr.x - 2, tr.y - 22, 4, 24, '#6b4a2a');
              R(tr.x - 2, tr.y - 22, 1, 24, '#8a6a42');
              circ(tr.x, tr.y - 29, 11, '#2a6b45');
              circ(tr.x - 6, tr.y - 24, 8, '#2f7d4f');
              circ(tr.x + 6, tr.y - 25, 8, '#3f9a5f');
              R(tr.x - 3, tr.y - 33, 4, 2, '#5fb675');
            }
          }
          {
            // the feeding station, on the side away from the pond
            const fd = zooFeeder(pen),
              fx = fd.x,
              fy = fd.y;
            if (pen.animal === 'elephant') {
              R(fx - 9, fy - 1, 18, 8, '#6b4a2a');
              R(fx - 9, fy - 1, 18, 1, '#8a6a42');
              R(fx - 8, fy - 4, 16, 4, '#d9c05a');
              R(fx - 5, fy - 5, 3, 1, '#e8d878');
            } else if (pen.animal === 'giraffe') {
              R(fx - 7, fy - 22, 2, 24, '#6b4a2a');
              R(fx + 5, fy - 22, 2, 24, '#6b4a2a');
              R(fx - 7, fy - 24, 14, 6, '#d9c05a');
              R(fx - 7, fy - 19, 14, 1, '#6b4a2a');
              R(fx - 5, fy - 25, 3, 1, '#e8d878');
            } else if (pen.animal === 'flamingo') {
              R(fx - 7, fy, 14, 5, '#d98a5a');
              R(fx - 6, fy, 12, 1, '#f0b88a');
              R(fx - 5, fy + 1, 10, 2, '#ff9a8a');
            } else {
              R(fx - 8, fy - 2, 16, 2, '#8a5a3a');
              R(fx - 7, fy, 2, 6, '#6b4a2a');
              R(fx + 5, fy, 2, 6, '#6b4a2a');
              R(fx - 6, fy - 4, 4, 2, '#ffd23f');
              R(fx - 1, fy - 5, 3, 3, '#e8453c');
              R(fx + 3, fy - 5, 3, 3, '#ff9f1c');
            }
          }
          if (pen.animal === 'monkey') {
            // climbing frame (the monkeys roam round it)
            R(cx - 18, cy - 12, 3, 24, '#6b4a2a');
            R(cx + 15, cy - 12, 3, 24, '#6b4a2a');
            R(cx - 18, cy - 12, 36, 3, '#8a6a42');
            R(cx - 18, cy - 2, 36, 2, '#8a6a42');
          }
        }
        // Gate at the south end of the main path: two posts and a sign.
        const gx = (pk.xm + 1) * TS,
          gy = (y1 - 1) * TS;
        R(gx - 36, gy - 8, 6, 24, '#c9a24a');
        R(gx + 30, gy - 8, 6, 24, '#c9a24a');
        R(gx - 36, gy - 10, 72, 8, '#2f7d4f');
        R(gx - 36, gy - 10, 72, 1, '#5fb675');
        label('ZOOLÓGICO', gx, gy - 6, '#fff');
      } else if (KD === 'sports') {
        const cx = pk.cx,
          cy = pk.cy,
          rx = pk.rx,
          ry = pk.ry,
          d = (x, y) => Math.pow((x + 0.5 - cx) / rx, 2) + Math.pow((y + 0.5 - cy) / ry, 2);
        each((x, y, t) => {
          const X = x * TS,
            Y = y * TS;
          if (t === T.PLAZA && d(x, y) >= 0.7 && d(x, y) < 1) {
            R(X, Y, 16, 16, '#b5533c');
            R(X, Y + 7, 16, 1, 'rgba(255,255,255,.4)');
            R(X + 2, Y + 2, 2, 2, '#9a4630');
          } else if (t === T.GRASS && d(x, y) < 0.7) R(X, Y, 16, 16, (x >> 1) % 2 ? '#5fa86d' : '#6bb778');
        });
        const PX = (cx - rx * 0.5) * TS,
          PY = (cy - ry * 0.5) * TS,
          PW = rx * TS,
          PH = ry * TS;
        R(PX, PY, PW, 2, '#fff');
        R(PX, PY + PH - 2, PW, 2, '#fff');
        R(PX, PY, 2, PH, '#fff');
        R(PX + PW - 2, PY, 2, PH, '#fff');
        R(PX + PW / 2 - 1, PY, 2, PH, '#fff');
        circ(PX + PW / 2, PY + PH / 2, 10, '#fff');
        circ(PX + PW / 2, PY + PH / 2, 8, '#63b074');
        R(PX + PW / 2 - 1, PY + PH / 2 - 1, 2, 2, '#fff');
        R(PX - 5, PY + PH / 2 - 8, 5, 16, '#e8e8e8');
        R(PX + PW, PY + PH / 2 - 8, 5, 16, '#e8e8e8');
        if (pk.court) {
          const [cx0, cy0, cw, ch] = pk.court,
            X = cx0 * TS,
            Y = cy0 * TS,
            W = cw * TS,
            H = ch * TS;
          R(X, Y, W, H, '#3a6ea8');
          R(X + 3, Y + 3, W - 6, H - 6, '#4a82c0');
          R(X + 3, Y + 3, W - 6, 2, '#fff');
          R(X + 3, Y + H - 5, W - 6, 2, '#fff');
          R(X + 3, Y + 3, 2, H - 6, '#fff');
          R(X + W - 5, Y + 3, 2, H - 6, '#fff');
          R(X + W / 2 - 1, Y + 3, 2, H - 6, '#fff');
          circ(X + W / 2, Y + H / 2, 8, '#fff');
          circ(X + W / 2, Y + H / 2, 6, '#4a82c0');
          R(X + 1, Y + H / 2 - 4, 3, 8, '#e8453c');
          R(X + W - 4, Y + H / 2 - 4, 3, 8, '#e8453c');
        }
      }
    }
    for (let y = pk.y0; y <= pk.y1; y++)
      for (let x = pk.x0; x <= pk.x1; x++) {
        const t = tiles[idx(x, y)];
        if (t === T.GRASS && Math.random() < 0.02) {
          const c = pk2(['#ff7aa2', '#ffd166', '#fff', '#c9a0dc']);
          R(x * TS + ri(1, 12), y * TS + ri(1, 12), 3, 3, c);
          R(x * TS + ri(1, 12), y * TS + ri(1, 12), 2, 2, c);
        } else if (t === T.SEA && Math.random() < 0.05) R(x * TS + ri(1, 12), y * TS + ri(1, 12), 3, 2, '#3f9a5a');
        else if (t === T.SEA && Math.random() < 0.01) {
          const dx = x * TS + ri(2, 11),
            dy = y * TS + ri(2, 11);
          R(dx, dy, 3, 2, '#fff');
          R(dx + 3, dy, 1, 1, '#ff9f1c');
        } else if (t === T.PLAZA && Math.random() < 0.012) {
          const bx2 = x * TS + ri(0, 8),
            by2 = y * TS + ri(0, 12);
          R(bx2, by2, 7, 3, '#8a5a3a');
          R(bx2, by2, 7, 1, '#b07a52');
        }
      }
    if (KD === 'plaza') label(pk.name.toUpperCase(), px, py + 30, '#2f5a3a');
    else if (KD !== 'palace')
      label(
        pk.name.toUpperCase(),
        ((pk.x0 + pk.x1 + 1) / 2) * TS,
        (pk.y1 - 0.4) * TS,
        KD === 'sports' ? '#fff' : '#2f5a3a'
      );
  });
  // Litter bins in the parks: on the grass beside the paved paths (every so often) and next to each vendor.
  {
    const bin = (bx, by) => {
      R(bx + 1, by + 12, 8, 2, 'rgba(20,10,30,.3)');
      R(bx + 2, by + 4, 6, 8, '#3f7a52');
      R(bx + 2, by + 4, 1, 8, '#5fa876');
      R(bx + 1, by + 3, 8, 2, '#2f5a3a');
      R(bx + 3, by + 6, 4, 1, '#2a4a34');
      R(bx + 3, by + 9, 4, 1, '#2a4a34');
    };
    PARKS.forEach(pk => {
      for (let ty = pk.y0 + 1; ty < pk.y1; ty++)
        for (let tx = pk.x0 + 1; tx < pk.x1; tx++) {
          if (tiles[idx(tx, ty)] !== T.GRASS || (tx * 7 + ty * 13) % 11 !== 0) continue;
          const nb = [tiles[idx(tx + 1, ty)], tiles[idx(tx - 1, ty)]];
          if (nb.includes(T.PLAZA) && !nb.includes(T.WALL)) bin(tx * TS + 3, ty * TS + 1);
        }
    });
    for (const n of NPCS) if (n.type === 'icecream' || n.type === 'food') bin(n.x - 24, n.y - 8);
  }
  // Superblock roofs by kind: 0 = a roof garden with a fountain, 1 = vertical roof lines and blue panels, 2 = a blue pool-like rectangle. Then rooftop boxes and the name.
  megas.forEach(m => {
    const X = m.x0 * TS,
      Y = m.y0 * TS,
      W = (m.x1 - m.x0 + 1) * TS,
      H = (m.y1 - m.y0 + 1) * TS,
      cx = X + W / 2,
      cy = Y + H / 2,
      wl = LOTW[lotId[idx(m.x0, m.y0)]];
    if (m.kind === 0 && W >= 96 && H >= 96) {
      const ix = X + 40,
        iy = Y + 40,
        iw = W - 80,
        ih = H - 80;
      R(ix - 3, iy - 3, iw + 6, ih + 6, shade(wl, -70));
      R(ix, iy, iw, ih, '#5f9a6c');
      R(ix, iy, iw, 3, '#4a8057');
      R(cx - 1, iy, 3, ih, '#d8c9a4');
      R(ix, cy - 1, iw, 3, '#d8c9a4');
      circ(cx, cy, 9, '#9a927f');
      circ(cx, cy, 6, '#5fd0e0');
      circ(cx, cy, 2, '#fff');
      for (let k = 0; k < 7; k++)
        circ(
          ix + 10 + ((k * 37) % Math.max(10, iw - 20)),
          iy + 10 + ((k * 53) % Math.max(10, ih - 20)),
          4,
          k % 2 ? '#3f9a5a' : '#2f7d4f'
        );
    } else if (m.kind === 1) {
      for (let x = X + 6; x < X + W - 4; x += 8) R(x, Y + 4, 1, H - 12, 'rgba(0,0,0,.13)');
      for (let y = Y + 24; y < Y + H - 28; y += 40)
        for (let x = X + 20; x < X + W - 30; x += 44) {
          R(x, y, 22, 10, '#8fb4c8');
          R(x + 1, y + 1, 20, 2, '#cfe6f0');
        }
    } else {
      const pw = Math.min(W - 64, 90),
        ph = Math.min(H - 64, 48);
      if (pw > 20 && ph > 16) {
        R(cx - pw / 2 - 3, cy - ph / 2 - 3, pw + 6, ph + 6, '#d9c9a4');
        R(cx - pw / 2, cy - ph / 2, pw, ph, '#58b3cc');
        R(cx - pw / 2, cy - ph / 2, pw, 3, '#8fd8e8');
        for (let k = 0; k < 4; k++) R(cx - pw / 2 + 6 + k * (pw / 4), cy + ph / 2 + 6, 8, 4, '#ff7aa2');
      }
    }
    for (let k = 0; k < Math.floor((W * H) / 1500); k++) {
      const rx = X + 12 + ((k * 61 + m.x0 * 7) % Math.max(12, W - 30)),
        ry = Y + 8 + ((k * 43 + m.y0 * 5) % Math.max(12, H - 24));
      R(rx, ry, 5, 4, '#9aa0a5');
      R(rx + 1, ry + 1, 3, 2, '#c7ccd0');
    }
    label(m.name.toUpperCase(), cx, Y + H - 14, '#3a2a3a');
  });
  function addDeco(x, y) {
    circ(x, y, 5, '#3f9a5a');
    circ(x, y, 2, '#8bd09a');
  }
  // palm trunks
  palms.forEach(p => {
    g.fillStyle = 'rgba(20,10,30,.3)';
    g.beginPath();
    g.ellipse(p.x + 4, p.y + 3, 6, 3, 0, 0, 7);
    g.fill();
    circ(p.x, p.y, 2.6, '#6b4a2e');
    circ(p.x, p.y, 1.4, '#8a6540');
  });
  // neon boards (unlit)
  signs.forEach(s => {
    if (s.big) return;
    R(s.x, s.y, s.w, s.h, '#241a2a');
    R(s.x + 1, s.y + 1, s.w - 2, s.h - 2, shade(s.c, -95));
    R(s.x + 1, s.y + 1, s.w - 2, 1, shade(s.c, -50));
  });
  // palm sprites
  palmSpr = document.createElement('canvas');
  palmSpr.width = palmSpr.height = 44;
  const pg = palmSpr.getContext('2d');
  palmSh = document.createElement('canvas');
  palmSh.width = palmSh.height = 44;
  const sg = palmSh.getContext('2d');
  for (let k = 0; k < 9; k++) {
    // Palm crown: 9 fronds spread evenly around the centre, each a line of 2 px dots 19 px long that droops by t * t * 4 px toward the tip.
    const a = (k * Math.PI * 2) / 9 + 0.2;
    for (let t = 0; t <= 1; t += 0.04) {
      const x = 22 + Math.cos(a) * t * 19,
        y = 22 + Math.sin(a) * t * 19 + t * t * 4;
      pg.fillStyle = t < 0.4 ? '#4d9d58' : k % 2 ? '#2f7d4f' : '#3a8c55';
      pg.fillRect(Math.round(x), Math.round(y), 2, 2);
      if (t > 0.3 && t < 0.9) {
        pg.fillRect(Math.round(x + Math.cos(a + 1.57) * 2), Math.round(y + Math.sin(a + 1.57) * 2), 1, 1);
        pg.fillRect(Math.round(x - Math.cos(a + 1.57) * 2), Math.round(y - Math.sin(a + 1.57) * 2), 1, 1);
      }
    }
  }
  pg.fillStyle = '#6b4a2e';
  pg.fillRect(21, 21, 3, 3);
  pg.fillStyle = '#8a6540';
  pg.fillRect(21, 21, 2, 2);
  sg.drawImage(palmSpr, 0, 0);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = 'rgba(20,10,30,.32)';
  sg.fillRect(0, 0, 44, 44);
}
genWorldDone();
/**
 * Runs renderWorld(). A thin wrapper, called once right above its definition at load.
 */
function genWorldDone() {
  renderWorld();
}

// Minimap: #mini is the on-screen canvas (one pixel per tile); miniBase holds the static map colours, one pixel per tile.
/* minimap base */
const mini = $('mini'),
  mg = mini.getContext('2d');
mini.width = MW;
mini.height = MH;
const miniBase = document.createElement('canvas');
miniBase.width = MW;
miniBase.height = MH;
(function () {
  const g = miniBase.getContext('2d');
  // Minimap colour per tile type (index = T.* value).
  const col = {
    0: '#1d7a95',
    1: '#7b7f89',
    2: '#a89d84',
    3: '#c88e6e',
    4: '#8f8577',
    5: '#6fae7e',
    6: '#6e6a62',
    7: '#ffd166',
    8: '#ff7aa2',
    9: '#ff7aa2',
    10: '#5f9e52',
    11: '#e8d29a'
  };
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      g.fillStyle = col[tiles[idx(x, y)]];
      g.fillRect(x, y, 1, 1);
    }
})();
