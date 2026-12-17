/* ==================== constants & helpers ==================== */
const TS = 16,
  P = 14,
  BX = 12,
  BY = 8,
  MW = BX * P + 4,
  MCH = BY * P + 4,
  MH = MCH + 16,
  WPX = MW * TS,
  HPX = MH * TS;
let VW = 480,
  VH = 300;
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
const BEACHES = [
  {x0: 16, x1: 62, name: 'Playa del Malecón'},
  {x0: 112, x1: 160, name: 'Playa Marianao'}
];
const SOLIDT = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0];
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
const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1]
];
const NX = i => (i * P + 2) * TS,
  NY = j => (j * P + 2) * TS;
const okNode = (i, j) => i >= 0 && i <= BX && j >= 0 && j <= BY;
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
const HST = ['Neptuno', 'San Rafael', 'Reina', 'Obispo', 'Teniente Rey', 'Zanja', 'Dragones', 'Monte', 'Malecón'];
const $ = id => document.getElementById(id);
const cv = $('cv'),
  ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  rand = (a, b) => a + Math.random() * (b - a),
  ri = (a, b) => Math.floor(rand(a, b + 1)),
  pick = a => a[Math.floor(Math.random() * a.length)];
const pk = a => a[Math.floor(Math.random() * a.length)];
const wrapA = a => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};
function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function shade(c, a) {
  const [r, g, b] = hex(c);
  const f = v => Math.max(0, Math.min(255, v + a));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function mixc(c1, c2, t) {
  const a = hex(c1),
    b = hex(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t)))})`;
}
