// Constants and small helpers shared by the whole game: map size, tile types, surface and solidity tables, the road
// node grid, street names, random and colour helpers, and the canvas and its 2D context.
// Depends on: the HTML elements #cv, and (at call time) tiles, BH, BV from 08-map.js.
// Used by every later file.

/* ==================== constants & helpers ==================== */
// Map geometry. TS = tile size in pixels. P = block period in tiles (a 4 tile road plus a 10 tile block).
// BX x BY = number of blocks. NB = block rows added in the north (the top of the map), BY0 = the original rows below them.
// Original block (bx, by0) is now at row by0 + NB. MW = map width in tiles. MCH = height of the city part (rows above the sea wall).
// MH = total height in tiles (MCH plus 16 rows of sea). WPX x HPX = world size in pixels.
const TS = 16,
  P = 14,
  BX = 12,
  NB = 3,
  BY0 = 8,
  BY = BY0 + NB,
  MW = BX * P + 4,
  MCH = BY * P + 4,
  MH = MCH + 16,
  WPX = MW * TS,
  HPX = MH * TS;
// Visible canvas size in pixels. Changed by setZoom() in 34-input.js (480 x 300 times the zoom).
let VW = 480,
  VH = 300;
// Size of the stage in stage pixels: 960x600 at least, larger on the axis where the window is wider than 16:10, so the game
// board fills the whole browser window. fit() in 35-character.js sets them; the canvas has half as many pixels (2x scale).
let SW = 960,
  SH = 600;
// Tile type ids, stored in the tiles array. Other tables (SOLIDT, SURF, the minimap colours) are indexed by these.
const T = {
  SEA: 0,
  ROAD: 1,
  SIDE: 2,
  BLDG: 3,
  COBBLE: 4,
  PLAZA: 5,
  WALL: 6,
  GARAGE: 7,
  GAS: 8,
  PUMP: 9,
  GRASS: 10,
  SAND: 11
};
// The two sand beaches along the sea edge: x0..x1 are tile columns, name is shown on the map.
const BEACHES = [
  {x0: 16, x1: 62, name: 'Playa del Malecón'},
  {x0: 112, x1: 160, name: 'Playa Marianao'}
];
// Indexed by tile type: 1 = solid (sea, building, wall, pump), 0 = passable.
const SOLIDT = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0];
// Driving surface by tile type: grip = sideways grip multiplier, sp = top speed multiplier. Types missing here use road (1).
const SURF = {
  1: {grip: 1, sp: 1},
  2: {grip: 0.9, sp: 0.82},
  4: {grip: 0.82, sp: 0.9},
  5: {grip: 0.9, sp: 0.88},
  7: {grip: 0.9, sp: 0.85},
  8: {grip: 0.9, sp: 0.85},
  10: {grip: 0.8, sp: 0.72},
  11: {grip: 0.62, sp: 0.6}
};
// Road grid directions by index d: 0 = +x (east), 1 = +y (south), 2 = -x (west), 3 = -y (north).
const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1]
];
/**
 * Pixel position of a road grid node's centre line. Nodes sit at the middle of each 4 tile wide road, every P tiles.
 * @param {number} i Node column (0..BX), or row (0..BY) for NY.
 * @returns {number} Pixels.
 */
const NX = i => (i * P + 2) * TS,
  NY = j => (j * P + 2) * TS;
/**
 * True if (i, j) is a node inside the road grid.
 * @param {number} i Node column, 0..BX.
 * @param {number} j Node row, 0..BY.
 * @returns {boolean}
 */
const okNode = (i, j) => i >= 0 && i <= BX && j >= 0 && j <= BY;
/**
 * Tells whether a car can drive along the road segment leaving node (i, j) in direction d. A segment is closed when it
 * is outside the grid or lies inside a park or superblock (listed in BH for horizontal and BV for vertical segments,
 * keyed "i,j" with the smaller node index).
 * @param {number} i Node column.
 * @param {number} j Node row.
 * @param {number} d Direction index into DIRS.
 * @returns {boolean}
 * Uses/changes: reads BH and BV (08-map.js).
 */
function edgeOk(i, j, d) {
  const dx = DIRS[d][0],
    dy = DIRS[d][1],
    ni = i + dx,
    nj = j + dy;
  if (!okNode(ni, nj)) return false;
  if (dx === 1) return !BH.has(i + ',' + j);
  if (dx === -1) return !BH.has(ni + ',' + j);
  if (dy === 1) return !BV.has(i + ',' + j);
  return !BV.has(i + ',' + nj);
}
// Street names used to name pickup points: VST by node column i (north-south streets), HST by node row j (east-west streets).
const VST = [
  'Cuba',
  'Aguiar',
  'Habana',
  'Compostela',
  'Egido',
  'Zulueta',
  'Prado',
  'Galiano',
  'Belascoaín',
  'Infanta',
  'Línea',
  'Calzada',
  'Paseo'
];
const HST = [
  'Tulipán',
  'Zapata',
  'Carlos III',
  'Neptuno',
  'San Rafael',
  'Reina',
  'Obispo',
  'Teniente Rey',
  'Zanja',
  'Dragones',
  'Monte',
  'Malecón'
];
// Shortcut for document.getElementById.
const $ = id => document.getElementById(id);
// The game canvas and its 2D context (smoothing off, pixel art).
const cv = $('cv'),
  ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
// Math helpers: clamp(v,a,b) limits v to a..b; lerp(a,b,t) blends; rand(a,b) is a random float in [a,b);
// ri(a,b) is a random integer in a..b inclusive; pick(arr) returns a random element. All use Math.random.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  rand = (a, b) => a + Math.random() * (b - a),
  ri = (a, b) => Math.floor(rand(a, b + 1)),
  pick = a => a[Math.floor(Math.random() * a.length)];
// Same as pick(); both are used in the code.
const pk = a => a[Math.floor(Math.random() * a.length)];
/**
 * Wraps an angle into the range -PI..PI.
 * @param {number} a Angle in radians.
 * @returns {number}
 */
const wrapA = a => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};
/**
 * Seeded random number generator (mulberry32), so that map and sprite generation gives the same result every run.
 * @param {number} a Seed (any integer).
 * @returns {function(): number} Function that returns a new float in [0,1) on each call.
 */
function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/**
 * Splits a '#rrggbb' colour into its parts. Only the 6 digit form works.
 * @param {string} c Colour such as '#f6d3b0'.
 * @returns {number[]} [r, g, b], each 0..255.
 */
function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
/**
 * Makes a colour lighter or darker by adding the same amount to each channel.
 * @param {string} c '#rrggbb' colour.
 * @param {number} a Amount to add to r, g and b (negative = darker). The result is clamped to 0..255.
 * @returns {string} 'rgb(r,g,b)' string.
 */
function shade(c, a) {
  const [r, g, b] = hex(c);
  const f = v => Math.max(0, Math.min(255, v + a));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
/**
 * Blends two colours.
 * @param {string} c1 '#rrggbb' start colour.
 * @param {string} c2 '#rrggbb' end colour.
 * @param {number} t 0 gives c1, 1 gives c2.
 * @returns {string} 'rgb(r,g,b)' string.
 */
function mixc(c1, c2, t) {
  const a = hex(c1),
    b = hex(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t)))})`;
}
