// Global game state: engine types, fleet prices, the state object S, input keys K, the player vehicle "me" and the
// shared entity lists (cars, peds, fx, cps). Everything here is plain data; no functions except NOPERM.
// Depends on: nothing at load time (NOPERM reads S and me when called).
// Read and written by almost every later file.

/* ==================== game state ==================== */
// Engine types the player can own. n = name, d = description, accel and maxV (maxV in px per second) set speed,
// loadPen = acceleration loss per passenger, torque = how little top speed drops with passengers (higher = less),
// fuel = fuel use multiplier, wear = damage multiplier, snd = engine sound id, price = shop price in dollars (v8 is the starting engine).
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
  },
  volga: {
    n: 'GAZ Volga four',
    d: 'Smooth and balanced, a government favourite. Purrs.',
    accel: 225,
    maxV: 178,
    loadPen: 0.09,
    torque: 0.5,
    fuel: 0.95,
    wear: 0.8,
    snd: 'volga',
    price: 320
  },
  zil: {
    n: 'ZIL truck V8',
    d: 'A lorry engine in a taxi. Huge pull, huge thirst. Lopes like a bear.',
    accel: 235,
    maxV: 170,
    loadPen: 0.02,
    torque: 0.95,
    fuel: 1.6,
    wear: 1.0,
    snd: 'zil',
    price: 560
  },
  peugeot: {
    n: 'Peugeot diesel (imported)',
    d: 'The quiet, thrifty diesel the lucky ones found. Clatters softly.',
    accel: 215,
    maxV: 172,
    loadPen: 0.06,
    torque: 0.7,
    fuel: 0.55,
    wear: 0.5,
    snd: 'pdiesel',
    price: 780
  }
};
// Prices in dollars for the fleet cars you can buy (index 0..3, see 30-garage.js).
const FLEETP = [500, 900, 1500, 2400];
// Font stack used for text drawn on the canvas UI.
const UIF = 'Quicksand,"Trebuchet MS",sans-serif';
/**
 * True when the taxi permit has run out and the player is carrying passengers (police then treat it as a violation).
 * @returns {boolean}
 * Uses/changes: reads S.permit, me.pax.
 */
const NOPERM = () => S.permit <= 0 && me.pax.length > 0;
// Main game state. Fields are added by other files too (S.foot, S.jail, S.buff, S.done, S.mpts...).
// mode = current screen or state ('title', 'play', 'paused', 'rivals', 'talk', 'map', 'garage', 'jail', 'pull', 'sink', 'won'...); clock = game seconds (15 seconds = 1 game hour from startHour);
// cam = camera centre in pixels; shake = screen shake; money, earned, lost, delivered, fleetEarn = score numbers;
// heat = police attention; permit = seconds of taxi permit left; bribeCd, copCD = cooldowns in seconds;
// cpTimer, newsTimer, spawnT = seconds until the next checkpoint, news item and passenger spawn;
// shortage = while above 0, gas stations are closed; station = radio station index; voice = speech on or off;
// hail = while above 0 waiting passengers walk to the car (set by honking); won = game won; zone = a zone the player is in, or null.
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
  // favor = official rides done for the Palacio de la Unidad (see palace in 25-npcs.js); limoGiven = 1 once the limousine was handed over
  favor: 0,
  limoGiven: 0,
  // horn / exhaust = the equipped ones (keys of HORN_DEFS / EXHAUST in 21b-horns.js); horns / exhs = the ones bought
  horn: 'std',
  horns: {std: 1},
  exh: 'std',
  exhs: {std: 1},
  // cigar = 1 while the player carries a cigar for the next bribe; paperD = the day of the newspaper last bought (0 = none); dayLast = the last day seen by paperTick; dl = end-of-day totals; plog = this week's bulletins
  cigar: 0,
  paperD: 0,
  dayLast: 1,
  dl: [],
  plog: [],
  // fuel in each gas station, 0 to 100 (keys s0, s1, ...): customers and the other drivers use it up, a tanker slowly refills it
  gasStock: {s0: 100, s1: 100, s2: 100},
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
// Held keys: 1 while pressed, 0 otherwise. Set in 34-input.js.
const K = {up: 0, down: 0, left: 0, right: 0, space: 0, run: 0, e: 0};
// The player's vehicle. x, y in pixels, a = heading in radians, vx, vy = velocity in pixels per second, L and W = size in pixels,
// pax = passengers on board, brk = damage 0..100, fuel 0..100, engine = key into ENG, own = engines owned,
// up = upgrades (wheel, shocks, bench), stall = stall state or null, spr = current sprite (from carSprite).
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
// Shared lists: cars = traffic, police and parked cars (all cars except the player's), peds = pedestrians, fx = short-lived effects, cps = police checkpoints (pushed in 19-heat.js).
const cars = [],
  peds = [],
  fx = [],
  cps = [];
// Camera top left corner in pixels (CX, CY). Computed every frame in 32-render.js from S.cam, the view size and screen shake.
let CX = 0,
  CY = 0;
