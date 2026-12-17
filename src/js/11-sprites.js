// Car sprites drawn once into small canvases with fillRect, plus colour palettes for cars, shirts and paint jobs.
// Depends on: mulberry, shade (07-constants.js).
// Used by: 14-ai-cars.js, 15-player.js, 18-theft.js, 26-animals.js (carSprite); 16-passengers.js, 30-garage.js (palettes).

/* ==================== sprites ==================== */
// Cache of finished car sprites, keyed by the options that change how they look (see carSprite).
const sprCache = {};
/**
 * Builds, or fetches from cache, the pixel-art sprite of a car seen from above, facing right (+x).
 * Draws body, cabin, windows, lights and bumpers, then the extras that are set in the options. Also makes a dark
 * "shadow" copy of the same shape. Rust spots use a generator seeded with o.seed, so the same car always looks the same.
 * @param {{t:string, col:string, roof?:string, seed?:number, rust?:number, tape?:*, door?:string, stack?:*, cop?:*, amb?:*}} o
 *   t = 'alm', 'mosk', 'lada' or 'bus' (sets the size); col = body colour; roof = roof colour (default a lighter body
 *   colour); rust = number of rust spots; tape = tape stripe; door = colour of a patched door; stack = smokestack;
 *   cop, amb = police and ambulance liveries (not drawn on buses).
 * @returns {{c:HTMLCanvasElement, sh:HTMLCanvasElement, L:number, W:number, ox:number, oy:number}} c = sprite,
 *   sh = shadow, L and W = car length and width in pixels, ox and oy = padding around the car inside the canvas.
 * Uses/changes: reads and writes sprCache.
 */
function carSprite(o) {
  const key = [o.t, o.col, o.roof, o.seed, o.rust, o.tape, o.door, o.stack, o.cop, o.amb].join('|');
  if (sprCache[key]) return sprCache[key];
  // Car size [length, width] in pixels by type. The canvas is 2 px longer and 4 px wider so wheels can stick out.
  const dims = {alm: [25, 12], mosk: [21, 10], lada: [20, 10], bus: [40, 14]}[o.t],
    L = dims[0],
    W = dims[1];
  const c = document.createElement('canvas');
  c.width = L + 2;
  c.height = W + 4;
  const g = c.getContext('2d');
  const ox = 1,
    oy = 2;
  const R = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(ox + x, oy + y, w, h);
  };
  const rnd = mulberry(o.seed || 1);
  [
    [3, -1],
    [L - 8, -1],
    [3, W - 1],
    [L - 8, W - 1]
  ].forEach(([x, y]) => R(x, y, 5, 2, '#17141a'));
  R(1, 0, L - 2, W, o.col);
  R(0, 1, L, W - 2, o.col);
  R(1, W - 1, L - 2, 1, shade(o.col, -38));
  R(1, 0, L - 2, 1, shade(o.col, 26));
  if (o.t === 'bus') {
    R(26, 1, 1, W - 2, shade(o.col, -40));
    R(3, 2, 20, W - 4, shade(o.col, 16));
    R(29, 2, 8, W - 4, shade(o.col, 10));
    R(37, 2, 2, W - 4, '#35566e');
    for (let k = 0; k < 4; k++) R(5 + k * 5, 3, 3, 2, shade(o.col, 34));
    R(L - 2, 1, 2, 2, '#fff4b0');
    R(L - 2, W - 3, 2, 2, '#fff4b0');
    R(0, 1, 1, 2, '#d63030');
    R(0, W - 3, 1, 2, '#d63030');
  } else {
    // Cabin position and length as fractions of the car length. Windshield and rear window are the blue 2 px bars next to it.
    const cabX = Math.round(L * 0.3),
      cabW = Math.round(L * (o.t === 'alm' ? 0.32 : 0.4));
    R(cabX, 1, cabW, W - 2, o.roof || shade(o.col, 18));
    R(cabX + 1, 2, cabW - 2, 1, 'rgba(255,255,255,.25)');
    R(cabX + cabW, 2, 2, W - 4, '#35566e');
    R(cabX - 2, 2, 2, W - 4, '#35566e');
    R(cabX + cabW + 4, 1, 1, W - 2, shade(o.col, -26));
    R(L - 2, 1, 2, 2, '#fff4b0');
    R(L - 2, W - 3, 2, 2, '#fff4b0');
    R(0, 1, 1, 2, '#d63030');
    R(0, W - 3, 1, 2, '#d63030');
    R(L - 1, 3, 1, W - 6, '#d8d8d8');
    R(0, 3, 1, W - 6, '#c8c8c8');
    if (o.t === 'alm') {
      R(0, 0, 4, 1, shade(o.col, 40));
      R(0, W - 1, 4, 1, shade(o.col, 40));
    }
    for (let k = 0; k < (o.rust || 0); k++)
      R(
        Math.floor(rnd() * L),
        Math.floor(rnd() * W),
        1 + Math.floor(rnd() * 2),
        1,
        rnd() < 0.5 ? '#8c4a2b' : '#a8643a'
      );
    if (o.door) R(cabX + 1, W - 4, cabW - 2, 3, o.door);
    if (o.tape)
      for (let k = 0; k < W - 3; k++) {
        R(cabX + cabW + 6 + k, 1 + k, 2, 1, '#bdbdb4');
      }
    if (o.stack) {
      R(L - 7, Math.floor(W / 2) - 1, 2, 2, '#1e1e1e');
      R(L - 7, Math.floor(W / 2) - 1, 1, 1, '#555');
    }
    if (o.cop) {
      /* police livery: white body and roof, blue hood and trunk, blue side stripes, roof light bar */
      const BL = '#1f4fa8',
        BD = '#16386f',
        hx = cabX + cabW + 2;
      R(2, 1, cabX - 3, W - 2, BL);
      R(hx, 1, L - 2 - hx, W - 2, BL); /* trunk + hood */
      R(hx + 1, Math.floor(W / 2) - 1, L - 4 - hx, 2, '#f4f4f4'); /* white hood stripe */
      R(1, 0, L - 2, 1, BD);
      R(1, W - 1, L - 2, 1, BD); /* dark side edge */
      R(cabX, 1, cabW, W - 2, '#f4f4f4');
      R(cabX, Math.floor(W / 2), cabW, 1, '#dcdcdc');
      R(cabX + 2, 1, 3, W - 2, '#2a2a2e'); /* light bar base */
      R(cabX + 3, 1, 1, Math.floor((W - 2) / 2), '#e8323c');
      R(cabX + 3, 1 + Math.floor((W - 2) / 2), 1, W - 2 - Math.floor((W - 2) / 2), '#2f6bff');
    }
    if (o.amb) {
      /* ambulance: white van body, red stripe, red cross on the roof, red/white light bar */
      const RD = '#d62b3a';
      R(1, 0, L - 2, 1, RD);
      R(1, W - 1, L - 2, 1, RD);
      R(2, 1, cabX - 3, W - 2, '#ececec');
      R(cabX, 1, cabW, W - 2, '#f8f8f8');
      R(cabX + 2, Math.floor(W / 2) - 3, 2, 6, RD);
      R(cabX + 1, Math.floor(W / 2) - 1, 4, 2, RD);
      R(cabX + cabW - 2, 1, 2, W - 2, '#2a2a2e');
      R(cabX + cabW - 2, 1, 1, Math.floor((W - 2) / 2), RD);
      R(cabX + cabW - 2, 1 + Math.floor((W - 2) / 2), 1, W - 2 - Math.floor((W - 2) / 2), '#ffffff');
    }
  }
  // Shadow: copy the sprite and fill every drawn pixel with translucent dark purple ('source-in' keeps only the sprite's shape).
  const sh = document.createElement('canvas');
  sh.width = c.width;
  sh.height = c.height;
  const sg = sh.getContext('2d');
  sg.drawImage(c, 0, 0);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = 'rgba(20,10,30,.38)';
  sg.fillRect(0, 0, c.width, c.height);
  return (sprCache[key] = {c, sh, L, W, ox, oy});
}
// Body colours for AI almendrones (ALMC), AI Ladas (LADAC) and passenger shirts (SHIRTS).
const ALMC = [
  '#e86a6a',
  '#f2c14e',
  '#5ec4b6',
  '#f4a6c0',
  '#8ecae6',
  '#b5c99a',
  '#d4a373',
  '#e9edc9',
  '#c9a0dc',
  '#ff9f68'
];
const LADAC = ['#e8e4d8', '#b9bdc2', '#c9b28a', '#8aa0b4', '#a7b58a'];
const SHIRTS = ['#e86a6a', '#f2c14e', '#5ec4b6', '#f4a6c0', '#8ecae6', '#fff', '#9b6bd0', '#ff9f68'];
// Paint jobs for the player's car in the garage: n = name, c = colour, p = price in dollars (0 = the original).
const PAINTS = [
  {n: 'Original rust', c: '#b9573c', p: 0},
  {n: 'Pastel teal', c: '#5ec4b6', p: 90},
  {n: 'Flamingo pink', c: '#f48fb1', p: 90},
  {n: 'Butter yellow', c: '#f6d365', p: 90},
  {n: 'Mint green', c: '#9be3c4', p: 90},
  {n: 'Sky blue', c: '#8ecae6', p: 90}
];
