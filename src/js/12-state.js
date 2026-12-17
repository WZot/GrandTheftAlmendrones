/* ==================== game state ==================== */
const ENG = {
  v8: {
    n: 'Chevy V8 (dying)',
    d: 'Fast and thirsty. Rattles itself apart.',
    accel: 245,
    maxV: 192,
    loadPen: 0.15,
    torque: 0.15,
    fuel: 1.35,
    wear: 1.25,
    snd: 'v8'
  },
  mosk: {
    n: 'Moskvitch 4-cylinder',
    d: 'Middling. Buzzes like an angry hornet.',
    accel: 205,
    maxV: 168,
    loadPen: 0.11,
    torque: 0.4,
    fuel: 0.85,
    wear: 0.9,
    snd: 'four',
    price: 150
  },
  diesel: {
    n: 'Soviet tractor diesel',
    d: 'Slow, but hauls a whole family. Smoky and loud. Sturdy.',
    accel: 200,
    maxV: 148,
    loadPen: 0.05,
    torque: 0.85,
    fuel: 0.62,
    wear: 0.6,
    snd: 'diesel',
    price: 420
  }
};
const FLEETP = [500, 900, 1500, 2400];
const UIF = 'Quicksand,"Trebuchet MS",sans-serif';
const NOPERM = () => S.permit <= 0 && me.pax.length > 0;
const S = {
  mode: 'title',
  clock: 0,
  anim: 0,
  cam: {x: 816, y: 1088},
  shake: 0,
  money: 100,
  heat: 0,
  permit: 150,
  bribeCd: 0,
  shortage: 0,
  station: 1,
  voice: true,
  hail: 0,
  delivered: 0,
  earned: 0,
  lost: 0,
  fleetEarn: 0,
  won: false,
  cpTimer: 35,
  newsTimer: 20,
  spawnT: 1,
  copCD: 0,
  prompt: '',
  startHour: 9,
  zone: null,
  chaseNear: 0
};
const K = {up: 0, down: 0, left: 0, right: 0, space: 0, run: 0};
const me = {
  kind: 'player',
  x: 816,
  y: 1088,
  a: Math.PI / 2,
  vx: 0,
  vy: 0,
  L: 25,
  W: 12,
  mass: 1,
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
  thr: 0,
  prevT: 7,
  spr: null,
  hitCD: 0
};
const cars = [],
  peds = [],
  fx = [],
  cps = [];
let CX = 0,
  CY = 0;
