// Car sprites drawn once into small canvases with fillRect, plus colour palettes for cars, shirts and paint jobs.
// Depends on: mulberry, shade (07-constants.js).
// Used by: 14-ai-cars.js, 15-player.js, 18-theft.js, 26-animals.js (carSprite); 16-passengers.js, 30-garage.js (palettes).

/* ==================== sprites ==================== */
// Cache of finished car sprites, keyed by the options that change how they look (see carSprite).
const sprCache = {};
// Models that are drawn by drawSpecial instead of the common car body: Soviet truck, motorcycle, Ural with sidecar,
// horse carriage and the love wagon.
const SPECIAL_T = ['truck', 'moto', 'ural', 'cart', 'love', 'delo', 'limo'];
/**
 * Draws one of the special vehicles (see SPECIAL_T) into a sprite, facing right.
 * @param {function(number,number,number,number,string):void} R Rectangle painter (x, y, w, h, colour) in car coordinates.
 * @param {{t:string, col:string, roof?:string}} o Sprite options. @param {number} L Length. @param {number} W Width.
 */
function drawSpecial(R, o, L, W) {
  const TY = '#17141a',
    GL = '#35566e',
    HL = '#fff4b0',
    TL = '#d63030';
  if (o.t === 'truck') {
    /* Soviet flatbed lorry (ZIL style): canvas-covered bed behind a boxy cab, three axles */
    [3, 11, 25].forEach(x => {
      R(x, -1, 5, 2, TY);
      R(x, W - 1, 5, 2, TY);
    });
    R(0, 1, 23, W - 2, shade(o.col, -22));
    R(1, 2, 21, W - 4, o.roof || '#7d8c5c');
    for (let x = 4; x < 21; x += 5) R(x, 2, 1, W - 4, shade(o.roof || '#7d8c5c', -24));
    R(1, 2, 21, 1, shade(o.roof || '#7d8c5c', 18));
    R(23, 0, 10, W, o.col);
    R(24, 1, 5, W - 2, shade(o.col, 20));
    R(29, 2, 3, W - 4, GL);
    R(23, W - 1, 10, 1, shade(o.col, -38));
    R(L - 2, 1, 2, 2, HL);
    R(L - 2, W - 3, 2, 2, HL);
    R(L - 1, 4, 1, W - 8, '#555');
    R(0, 2, 1, 2, TL);
    R(0, W - 4, 1, 2, TL);
  } else if (o.t === 'moto') {
    /* motorcycle with a rider in a red helmet */
    R(0, 2, 3, 2, TY);
    R(L - 3, 2, 3, 2, TY);
    R(2, 2, 8, 2, o.col);
    R(2, 2, 8, 1, shade(o.col, 26));
    R(4, 0, 3, W, '#5a4a6a');
    R(4, 0, 3, 1, shade('#5a4a6a', -20));
    R(5, 2, 2, 2, '#d33a3a');
    R(8, 0, 1, W, '#9a9a9a');
    R(L - 1, 2, 1, 2, HL);
    R(0, 2, 1, 2, TL);
  } else if (o.t === 'ural') {
    /* Soviet motorcycle with a sidecar on the right-hand side */
    R(0, 2, 3, 2, TY);
    R(L - 3, 2, 3, 2, TY);
    R(7, W - 2, 3, 2, TY);
    R(3, 5, 10, 4, o.col);
    R(3, 5, 10, 1, shade(o.col, 26));
    R(5, 6, 5, 2, shade(o.col, -34));
    R(12, 6, 1, 2, GL);
    R(5, 4, 2, 1, '#444');
    R(2, 2, 9, 3, o.col);
    R(6, 1, 3, 4, '#5a4a6a');
    R(7, 2, 2, 2, '#7a8a50');
    R(10, 1, 1, 5, '#9a9a9a');
    R(L - 1, 2, 1, 2, HL);
    R(0, 2, 1, 2, TL);
  } else if (o.t === 'cart') {
    /* horse-drawn coche: canopy carriage behind a brown horse, as taxis in the old town */
    R(3, -1, 6, 2, '#3a2a1a');
    R(3, W - 1, 6, 2, '#3a2a1a');
    R(1, 1, 16, W - 2, o.col);
    R(1, 1, 16, 1, shade(o.col, 26));
    R(2, 2, 12, W - 4, o.roof || '#f2e8c8');
    for (let x = 3; x < 14; x += 3) R(x, 2, 1, W - 4, shade(o.roof || '#f2e8c8', -22));
    R(1, 2, 1, W - 4, '#e8b24a');
    R(14, 3, 3, W - 6, shade(o.col, -34));
    R(15, 5, 2, 2, '#e9d8a0');
    R(17, 3, 6, 1, '#5a3a1a');
    R(17, W - 4, 6, 1, '#5a3a1a');
    R(19, 3, 9, W - 6, '#7a4a2a');
    R(19, 3, 9, 1, '#8a5a3a');
    R(27, 4, 3, 4, '#8a5a3a');
    R(26, 3, 2, 1, '#2a1a10');
    R(26, 8, 2, 1, '#2a1a10');
    R(17, 5, 3, 2, '#2a1a10');
    [20, 25].forEach(x => {
      R(x, 2, 1, 1, '#4a2a14');
      R(x, W - 3, 1, 1, '#4a2a14');
    });
  } else if (o.t === 'delo') {
    /* stainless-steel DeLorean (easter egg): brushed body, black louvres over the rear window, glowing flux vents */
    [3, L - 9].forEach(x => {
      R(x, -1, 5, 2, TY);
      R(x, W - 1, 5, 2, TY);
    });
    R(1, 0, L - 2, W, o.col);
    R(0, 1, L, W - 2, o.col);
    R(1, W - 1, L - 2, 1, shade(o.col, -38));
    R(1, 0, L - 2, 1, shade(o.col, 26));
    R(7, 1, 8, W - 2, '#aeb3bb');
    R(8, 1, 6, 1, '#d8dce2');
    R(7, Math.floor(W / 2), 8, 1, '#8b9099');
    R(15, 2, 2, W - 4, GL);
    R(5, 2, 2, W - 4, GL);
    for (let k = 0; k < 3; k++) R(1 + k, 2, 1, W - 4, '#2a2a30');
    R(0, 2, 1, W - 4, '#ff7a30');
    R(L - 7, 1, 5, W - 2, shade(o.col, 14));
    R(L - 2, 1, 2, 2, HL);
    R(L - 2, W - 3, 2, 2, HL);
    R(L - 1, 4, 1, W - 8, '#555');
  } else if (o.t === 'limo') {
    /* the government limousine: a long black saloon with tinted glass, a hood ornament and a pennant */
    [3, 12, L - 9].forEach(x => {
      R(x, -1, 5, 2, TY);
      R(x, W - 1, 5, 2, TY);
    });
    R(1, 0, L - 2, W, o.col);
    R(0, 1, L, W - 2, o.col);
    R(1, W - 1, L - 2, 1, shade(o.col, -22));
    R(1, 0, L - 2, 1, shade(o.col, 34));
    R(7, 2, 18, W - 4, shade(o.col, 12));
    R(7, 2, 18, 1, '#222c36');
    R(7, W - 3, 18, 1, '#222c36');
    R(25, 2, 3, W - 4, GL);
    R(5, 2, 2, W - 4, GL);
    R(12, 1, 1, W - 2, shade(o.col, -26));
    R(18, 1, 1, W - 2, shade(o.col, -26));
    R(L - 6, 3, 3, W - 6, shade(o.col, 22));
    R(L - 5, Math.floor(W / 2), 2, 1, '#e0e0e0');
    R(L - 2, 1, 2, 2, HL);
    R(L - 2, W - 3, 2, 2, HL);
    R(L - 1, 4, 1, W - 8, '#9a9a9a');
    R(0, 1, 1, 2, TL);
    R(0, W - 3, 1, 2, TL);
    R(L - 8, 0, 3, 1, '#2ec4b6');
    R(L - 8, W - 1, 3, 1, '#2ec4b6');
  } else if (o.t === 'love') {
    /* the love wagon: a long pink convertible with red velvet seats and a heart on the boot */
    [3, L - 9].forEach(x => {
      R(x, -1, 5, 2, TY);
      R(x, W - 1, 5, 2, TY);
    });
    R(1, 0, L - 2, W, o.col);
    R(0, 1, L, W - 2, o.col);
    R(1, W - 1, L - 2, 1, shade(o.col, -38));
    R(1, 0, L - 2, 1, shade(o.col, 26));
    R(6, 2, 19, W - 4, '#8a1f4a');
    for (let k = 0; k < 3; k++) R(8 + k * 6, 3, 3, W - 6, '#f7d1e0');
    R(25, 2, 2, W - 4, GL);
    R(27, 1, 4, W - 2, shade(o.col, 22));
    R(27, Math.floor(W / 2) - 1, 5, 2, '#ff5a8a');
    [
      [1, 0],
      [3, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [1, 2],
      [2, 2],
      [3, 2],
      [2, 3]
    ].forEach(([x, y]) => R(1 + x, 4 + y, 1, 1, '#d62b3a'));
    R(0, 0, 3, 1, shade(o.col, 40));
    R(0, W - 1, 3, 1, shade(o.col, 40));
    R(L - 2, 1, 2, 2, HL);
    R(L - 2, W - 3, 2, 2, HL);
    R(0, 1, 1, 2, TL);
    R(0, W - 3, 1, 2, TL);
  }
}
/**
 * Builds, or fetches from cache, the pixel-art sprite of a car seen from above, facing right (+x).
 * Draws body, cabin, windows, lights and bumpers, then the extras that are set in the options. Also makes a dark
 * "shadow" copy of the same shape. Rust spots use a generator seeded with o.seed, so the same car always looks the same.
 * @param {{t:string, col:string, roof?:string, seed?:number, rust?:number, tape?:*, door?:string, stack?:*, cop?:*, amb?:*}} o
 *   t = 'alm', 'mosk', 'lada', 'bus', 'truck', 'moto', 'ural', 'cart' or 'love' (sets the size and the drawing); col = body colour; roof = roof colour (default a lighter body
 *   colour); rust = number of rust spots; tape = tape stripe; door = colour of a patched door; stack = smokestack;
 *   cop, amb = police and ambulance liveries (not drawn on buses).
 * @returns {{c:HTMLCanvasElement, sh:HTMLCanvasElement, L:number, W:number, ox:number, oy:number}} c = sprite,
 *   sh = shadow, L and W = car length and width in pixels, ox and oy = padding around the car inside the canvas.
 * Uses/changes: reads and writes sprCache.
 */
function carSprite(o) {
  const key = [o.t, o.col, o.roof, o.seed, o.rust, o.tape, o.door, o.stack, o.cop, o.ant, o.amb].join('|');
  if (sprCache[key]) return sprCache[key];
  // Car size [length, width] in pixels by type. The canvas is 2 px longer and 4 px wider so wheels can stick out.
  const dims = {
      alm: [25, 12],
      mosk: [21, 10],
      lada: [20, 10],
      bus: [40, 14],
      truck: [34, 13],
      moto: [12, 6],
      ural: [16, 10],
      cart: [30, 12],
      love: [32, 12],
      delo: [24, 11],
      limo: [34, 11]
    }[o.t],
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
  const special = SPECIAL_T.includes(o.t);
  if (!special) {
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
  }
  if (special) drawSpecial(R, o, L, W);
  else if (o.t === 'bus') {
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
    if (o.ant) {
      /* an unmarked police Lada: a thin antenna on the rear of the roof, the only clue */
      R(cabX, Math.floor(W / 2) - 1, 1, 3, '#202024');
      R(cabX, Math.floor(W / 2), 2, 1, '#d8d8d8');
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
/**
 * Picks the model of an ordinary car on the road or at the curb: mostly almendrones, Moskvitches and Ladas, with the
 * occasional Soviet truck, motorcycle, Ural with sidecar, horse carriage or love wagon.
 * @returns {string} A model code for carSprite (alm, mosk, lada, truck, moto, ural, cart, love).
 */
function rollModel() {
  const r = Math.random();
  return r < 0.46
    ? 'alm'
    : r < 0.7
      ? 'mosk'
      : r < 0.86
        ? 'lada'
        : r < 0.9
          ? 'truck'
          : r < 0.93
            ? 'moto'
            : r < 0.95
              ? 'ural'
              : r < 0.98
                ? 'cart'
                : 'love';
}
/**
 * Body colour for a model: Ladas, trucks, carriages and the love wagon have their own palettes.
 * @param {string} t Model code. @returns {string} A colour as #rrggbb.
 */
function modelColour(t) {
  return t === 'lada'
    ? pick(LADAC)
    : t === 'truck'
      ? pick(['#5f7a4a', '#6a6a52', '#7a5a3a', '#4f6a7a'])
      : t === 'ural'
        ? pick(['#6a7a4a', '#5a6a7a', '#7a4a3a'])
        : t === 'cart'
          ? pick(['#8a3a3a', '#3a5a8a', '#2f7a5a', '#6a4a8a'])
          : t === 'love'
            ? '#f4a6c0'
            : t === 'limo'
              ? '#1b1b24'
              : pick(ALMC);
}
// Model names for messages, plus seats (VCAP), top-speed factors (VK in 18-theft.js) and mass (MODEL_MASS) for the special models.
const VCAP = {truck: 3, moto: 1, ural: 2, cart: 4, love: 8, limo: 4};
const MODEL_MASS = {truck: 2.4, moto: 0.45, ural: 0.7, cart: 1.4, love: 1.4, limo: 1.9};
const MODEL_CRUISE = {truck: [40, 60], moto: [70, 95], ural: [55, 75], cart: [26, 36], love: [50, 70], limo: [60, 80]};
/**
 * Name of a vehicle model for messages. @param {string} t Model code. @returns {string} Translated name.
 */
function modelName(t) {
  return t === 'truck'
    ? _t('Soviet truck')
    : t === 'moto'
      ? _t('motorcycle')
      : t === 'ural'
        ? _t('Ural with a sidecar')
        : t === 'cart'
          ? _t('horse carriage')
          : t === 'love'
            ? _t('love wagon')
            : t === 'limo'
              ? _t('government limousine')
              : _t('car');
}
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
