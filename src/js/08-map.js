/* ==================== map ==================== */
const tiles = new Uint8Array(MW * MH),
  lotId = new Uint16Array(MW * MH);
const idx = (x, y) => y * MW + x;
const tileAt = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? T.WALL : tiles[y * MW + x]);
const solidTile = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || SOLIDT[tiles[y * MW + x]] === 1;
const WALLS = [
  '#f2c6a0',
  '#a8d8c8',
  '#f4e29a',
  '#e9a5b5',
  '#9ec9e2',
  '#d9b8e0',
  '#f0a888',
  '#c7d98c',
  '#e8d3b0',
  '#88c4c0'
];
const LOTW = [],
  LOTR = [],
  LOTK = [];
const palms = [],
  palmGrid = {},
  signs = [],
  BV = new Set(),
  BH = new Set(),
  megas = [],
  SUPERUSED = {},
  PARKS = [];
const NEON = ['#ff4fa3', '#33e0ff', '#ffe14d', '#7dff7a', '#ff7a3d'];
const SP = {
  '1,2': {k: 'plaza', n: 'Plaza Vieja'},
  '3,3': {k: 'plaza', n: 'Parque Central'},
  '2,0': {k: 'plaza', n: 'Plaza de Armas'},
  '5,5': {k: 'plaza', n: 'Plaza del Cristo'},
  '4,3': {k: 'capitolio', n: 'CAPITOLIO'},
  '11,7': {k: 'hotel', n: 'HOTEL NACIONAL'},
  '0,7': {k: 'fort', n: 'CASTILLO DE LA PUNTA'},
  '7,5': {k: 'grand', n: 'GRAN HOTEL'},
  '9,2': {k: 'stadium', n: 'ESTADIO'},
  '6,2': {k: 'market', n: 'MERCADO'},
  '9,5': {k: 'park', n: 'PARQUE DEL LAGO'},
  '3,7': {k: 'garage'},
  '2,4': {k: 'gas'},
  '7,1': {k: 'gas'},
  '10,5': {k: 'gas'}
};
const GARAGE_Z = {x: (3 * P + 4 + 5) * TS, y: (7 * P + 4 + 8) * TS, r: 42};
const GAS_Z = [
  [2, 4],
  [7, 1],
  [10, 5]
].map(([bx, by]) => ({x: (bx * P + 4 + 5) * TS, y: (by * P + 4 + 3.5) * TS, r: 32}));
function blockO(bx, by) {
  return {x: (bx * P + 4) * TS, y: (by * P + 4) * TS};
}
function addPalm(x, y) {
  const tt = tileAt(Math.floor(x / TS), Math.floor(y / TS));
  if (tt !== T.SIDE && tt !== T.PLAZA && tt !== T.GRASS && tt !== T.SAND) return;
  const p = {x, y};
  palms.push(p);
  const k = Math.floor(y / TS) * MW + Math.floor(x / TS);
  (palmGrid[k] = palmGrid[k] || []).push(p);
}
function genMap() {
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      let t;
      if (y > MCH) t = T.SEA;
      else if (y === MCH) t = T.WALL;
      else {
        const rx = x % P < 4,
          ry = y % P < 4;
        if (rx || ry) t = T.ROAD;
        else {
          const lx = (x % P) - 4,
            ly = (y % P) - 4;
          t = lx === 0 || lx === 9 || ly === 0 || ly === 9 ? T.SIDE : T.BLDG;
        }
      }
      tiles[idx(x, y)] = t;
    }
  BEACHES.forEach(b => {
    for (let x = b.x0; x <= b.x1; x++) {
      const dep = 5 + Math.round(1.4 * Math.sin(x * 0.33) + Math.sin(x * 0.11 + 1));
      for (let y = MCH; y <= MCH + dep; y++) tiles[idx(x, y)] = T.SAND;
      if (x % 10 === 3) addPalm((x + 0.5) * TS, (MCH + 1.5) * TS);
    }
  });
  const bt = (bx, by, lx, ly) => idx(bx * P + 4 + lx, by * P + 4 + ly);
  const rect = (bx, by, x0, y0, x1, y1, t) => {
    for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) tiles[bt(bx, by, lx, ly)] = t;
  };
  for (let by = 0; by < BY; by++)
    for (let bx = 0; bx < BX; bx++) {
      const sp = SP[bx + ',' + by],
        k = sp && sp.k;
      if (k === 'plaza') {
        rect(bx, by, 1, 1, 8, 8, T.PLAZA);
        rect(bx, by, 4, 4, 5, 5, T.WALL);
        const o = blockO(bx, by);
        [
          [2, 2],
          [7, 2],
          [2, 7],
          [7, 7]
        ].forEach(([a, b]) => addPalm(o.x + (a + 0.5) * TS, o.y + (b + 0.5) * TS));
      } else if (k === 'market') {
        rect(bx, by, 1, 1, 8, 8, T.PLAZA);
        for (const ly of [2, 4, 6]) for (const lx of [2, 3, 6, 7]) tiles[bt(bx, by, lx, ly)] = T.BLDG;
      } else if (k === 'park') {
        rect(bx, by, 1, 1, 8, 8, T.PLAZA);
        rect(bx, by, 3, 3, 6, 6, T.SEA);
        const o = blockO(bx, by);
        [
          [2, 2],
          [7, 2],
          [2, 7],
          [7, 7],
          [1.6, 4.5],
          [8.4, 4.5]
        ].forEach(([a, b]) => addPalm(o.x + (a + 0.5) * TS, o.y + (b + 0.5) * TS));
      } else if (k === 'garage') {
        rect(bx, by, 2, 6, 7, 9, T.GARAGE);
      } else if (k === 'gas') {
        rect(bx, by, 2, 0, 7, 5, T.GAS);
        tiles[bt(bx, by, 3, 3)] = T.PUMP;
        tiles[bt(bx, by, 6, 3)] = T.PUMP;
      } else if (!k && bx <= 5) {
        if ((bx + by * 2) % 3 === 0)
          for (let ly = 0; ly <= 9; ly++) {
            tiles[bt(bx, by, 4, ly)] = T.COBBLE;
            tiles[bt(bx, by, 5, ly)] = T.COBBLE;
          }
        if ((bx * 2 + by) % 4 === 1)
          for (let lx = 0; lx <= 9; lx++) {
            tiles[bt(bx, by, lx, 4)] = T.COBBLE;
            tiles[bt(bx, by, lx, 5)] = T.COBBLE;
          }
      }
      // lots
      const rr = mulberry(bx * 977 + by * 131 + 7);
      for (let q = 0; q < 4; q++) {
        const li = (by * BX + bx) * 4 + q;
        let w = WALLS[Math.floor(rr() * WALLS.length)],
          r,
          kind = rr() < 0.4 ? 1 : 0;
        r = kind ? '#b85c3f' : mixc(w, '#8f8a80', 0.62);
        if (k === 'capitolio') {
          w = '#ece6d6';
          r = '#d9d4c6';
          kind = 0;
        }
        if (k === 'hotel') {
          w = '#f5d5c0';
          r = '#e3b8a3';
          kind = 0;
        }
        if (k === 'fort') {
          w = '#b9ac8e';
          r = '#a09378';
          kind = 0;
        }
        if (k === 'grand') {
          w = '#a6dccd';
          r = '#7dc0b2';
          kind = 0;
        }
        if (k === 'stadium') {
          w = '#cfd8dc';
          r = '#b0bec5';
          kind = 0;
        }
        LOTW[li] = w;
        LOTR[li] = r;
        LOTK[li] = kind;
      }
      for (let ly = 1; ly <= 8; ly++)
        for (let lx = 1; lx <= 8; lx++) {
          const i = bt(bx, by, lx, ly);
          if (tiles[i] === T.BLDG) lotId[i] = (by * BX + bx) * 4 + (lx >= 5 ? 1 : 0) + (ly >= 5 ? 2 : 0);
        }
    }
  // big parks: merge blocks into open grass with lakes, bridges, paths and a fountain plaza
  {
    const pr = mulberry(777),
      order2 = [];
    for (let by = 0; by < BY; by++) for (let bx = 0; bx < BX; bx++) order2.push([bx, by]);
    for (let i = order2.length - 1; i > 0; i--) {
      const j = Math.floor(pr() * (i + 1));
      [order2[i], order2[j]] = [order2[j], order2[i]];
    }
    const PS = [
        [2, 2],
        [3, 2],
        [2, 3],
        [3, 3],
        [2, 2],
        [3, 3],
        [4, 2],
        [2, 2]
      ],
      PN = [
        'Parque Maceo',
        'Bosque de la Habana',
        'Parque Lenin',
        'Jardín Botánico',
        'Parque Almendares',
        'Parque de los Enamorados',
        'Parque Metropolitano',
        'Parque Zoológico'
      ];
    let np = 0;
    for (const [bx, by] of order2) {
      if (np >= 7) break;
      const [w, h] = PS[Math.floor(pr() * PS.length)];
      if (bx + w > BX || by + h > BY) continue;
      let ok = true;
      for (let y = by; y < by + h && ok; y++)
        for (let x = bx; x < bx + w; x++)
          if (SP[x + ',' + y] || SUPERUSED[x + ',' + y]) {
            ok = false;
            break;
          }
      if (!ok) continue;
      for (let y = by; y < by + h; y++) for (let x = bx; x < bx + w; x++) SUPERUSED[x + ',' + y] = 1;
      const x0 = bx * P + 5,
        x1 = (bx + w - 1) * P + 12,
        y0 = by * P + 5,
        y1 = (by + h - 1) * P + 12,
        W = x1 - x0 + 1,
        H = y1 - y0 + 1;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles[idx(x, y)] = T.GRASS;
      const K = ['plaza', 'forest', 'lake', 'botanic', 'river', 'lovers', 'sports'][np % 7];
      let xm = x0 + Math.floor(W * 0.68),
        ym = y0 + Math.floor(H * 0.68),
        yb = y0 + Math.floor(H * 0.32),
        palmD = 0.055,
        G = {};
      const set = (x, y, t) => {
          if (x >= x0 && x <= x1 && y >= y0 && y <= y1) tiles[idx(x, y)] = t;
        },
        isG = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && tiles[idx(x, y)] === T.GRASS;
      const hpath = y => {
          for (let x = x0; x <= x1; x++) {
            set(x, y, T.PLAZA);
            set(x, y + 1, T.PLAZA);
          }
        },
        vpath = x => {
          for (let y = y0; y <= y1; y++) {
            set(x, y, T.PLAZA);
            set(x + 1, y, T.PLAZA);
          }
        };
      if (K === 'plaza') {
        const lx = x0 + W * 0.3,
          ly = y0 + H * 0.32,
          rx = Math.max(3, W * 0.17),
          ry = Math.max(3, H * 0.19);
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++)
            if (Math.pow((x - lx) / rx, 2) + Math.pow((y - ly) / ry, 2) < 1) tiles[idx(x, y)] = T.SEA;
        yb = Math.round(ly);
        for (let x = x0; x <= x1; x++) {
          tiles[idx(x, yb)] = T.PLAZA;
          tiles[idx(x, yb + 1)] = T.PLAZA;
          tiles[idx(x, ym)] = T.PLAZA;
          tiles[idx(x, ym + 1)] = T.PLAZA;
        }
        for (let y = y0; y <= y1; y++) {
          tiles[idx(xm, y)] = T.PLAZA;
          tiles[idx(xm + 1, y)] = T.PLAZA;
        }
        for (let dy = -2; dy <= 3; dy++) for (let dx = -2; dx <= 3; dx++) tiles[idx(xm + dx, ym + dy)] = T.PLAZA;
        for (let dy = 0; dy <= 1; dy++) for (let dx = 0; dx <= 1; dx++) tiles[idx(xm + dx, ym + dy)] = T.WALL;
      } else if (K === 'forest') {
        palmD = 0.17;
        xm = x0 + Math.floor(W / 2) - 1;
        ym = y0 + Math.floor(H / 2) - 1;
        for (let x = x0; x <= x1; x++) {
          const yy = Math.round(ym + Math.sin((x - x0) * 0.28) * H * 0.2);
          set(x, yy, T.PLAZA);
          set(x, yy + 1, T.PLAZA);
        }
        for (let y = y0; y <= y1; y++) {
          const xx = Math.round(xm + Math.cos((y - y0) * 0.3) * W * 0.2);
          set(xx, y, T.PLAZA);
          set(xx + 1, y, T.PLAZA);
        }
        for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) set(xm + dx, ym + dy, T.PLAZA);
        const px0 = x0 + W * 0.22,
          py0 = y0 + H * 0.74;
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++)
            if (isG(x, y) && Math.pow((x - px0) / 3.2, 2) + Math.pow((y - py0) / 2.2, 2) < 1) set(x, y, T.SEA);
      } else if (K === 'lake') {
        palmD = 0.06;
        const cx = x0 + W / 2,
          cy = y0 + H / 2,
          rx = W * 0.34,
          ry = H * 0.3;
        G = {cx, cy, rx, ry};
        xm = Math.round(cx) - 1;
        ym = Math.round(cy) - 1;
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const d = Math.pow((x + 0.5 - cx) / rx, 2) + Math.pow((y + 0.5 - cy) / ry, 2);
            if (d < 1) set(x, y, T.SEA);
            else if (d < 1.6) set(x, y, T.PLAZA);
          }
        const by = Math.round(cy) - 1;
        for (let x = Math.floor(cx - rx) - 2; x <= Math.ceil(cx + rx) + 2; x++) {
          set(x, by, T.PLAZA);
          set(x, by + 1, T.PLAZA);
        }
        for (let y = y0; y <= y1; y++) {
          const xx = Math.round(cx) - 1;
          if (Math.pow((xx + 0.5 - cx) / rx, 2) + Math.pow((y + 0.5 - cy) / ry, 2) >= 1.5) {
            set(xx, y, T.PLAZA);
            set(xx + 1, y, T.PLAZA);
          }
        }
      } else if (K === 'botanic') {
        palmD = 0.012;
        xm = x0 + Math.floor(W / 2) - 1;
        ym = y0 + Math.floor(H / 2) - 1;
        vpath(xm);
        hpath(ym);
        for (let dy = -1; dy <= 2; dy++) for (let dx = -3; dx <= 4; dx++) set(xm + dx, ym + dy, T.PLAZA);
        for (let dy = 0; dy <= 1; dy++) for (let dx = -1; dx <= 2; dx++) set(xm + dx, ym + dy, T.WALL);
        G.ponds = [
          [x0 + W * 0.25, y0 + H * 0.25],
          [x0 + W * 0.75, y0 + H * 0.75]
        ];
        G.ponds.forEach(([px, py]) => {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++)
              if (isG(x, y) && Math.pow((x - px) / 2.6, 2) + Math.pow((y - py) / 2, 2) < 1) set(x, y, T.SEA);
        });
      } else if (K === 'river') {
        palmD = 0.09;
        xm = x0 + Math.floor(W * 0.5);
        ym = y0 + Math.floor(H * 0.5);
        for (let y = y0; y <= y1; y++) {
          const c = x0 + W * 0.46 + Math.sin((y - y0) * 0.32) * W * 0.08;
          for (let x = x0; x <= x1; x++) if (Math.abs(x + 0.5 - c) < 1.7) set(x, y, T.SEA);
        }
        vpath(x0 + Math.floor(W * 0.12));
        vpath(x0 + Math.floor(W * 0.8));
        hpath(y0 + Math.floor(H * 0.28));
        hpath(y0 + Math.floor(H * 0.72));
      } else if (K === 'lovers') {
        palmD = 0.05;
        const cx = x0 + W / 2,
          cy = y0 + H * 0.46,
          sc = Math.min(W, H) * 0.24;
        G = {cx, cy, sc};
        xm = Math.round(cx) - 1;
        ym = Math.round(cy) - 1;
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const u = (x + 0.5 - cx) / sc,
              v = (-(y + 0.5 - cy) / sc) * 1.05;
            if (Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v < 0) set(x, y, T.SEA);
          }
        vpath(x0 + 2);
        vpath(x1 - 3);
        hpath(y0 + Math.floor(H * 0.84));
        hpath(y0 + 1);
      } else {
        palmD = 0.03;
        const cx = x0 + W / 2,
          cy = y0 + H / 2,
          rx = W * 0.4,
          ry = H * 0.38;
        G = {cx, cy, rx, ry};
        xm = Math.round(cx) - 1;
        ym = Math.round(cy) - 1;
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const d = Math.pow((x + 0.5 - cx) / rx, 2) + Math.pow((y + 0.5 - cy) / ry, 2);
            if (d >= 0.7 && d < 1) set(x, y, T.PLAZA);
          }
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const d = Math.pow((x + 0.5 - cx) / rx, 2) + Math.pow((y + 0.5 - cy) / ry, 2);
            if (
              d >= 1 &&
              (x === Math.round(cx) - 1 || x === Math.round(cx) || y === Math.round(cy) - 1 || y === Math.round(cy))
            )
              set(x, y, T.PLAZA);
          }
        if (W >= 26 && H >= 20) {
          G.court = [x1 - 7, y0 + 2, 6, 4];
          for (let y = y0 + 2; y < y0 + 6; y++) for (let x = x1 - 7; x < x1 - 1; x++) set(x, y, T.PLAZA);
        }
      }
      for (let x = x0 - 1; x <= x1 + 1; x++)
        for (const y of [y0 - 1, y1 + 1]) {
          const t = tiles[idx(x, y)];
          if (t === T.COBBLE || t === T.ROAD) tiles[idx(x, y)] = T.SIDE;
        }
      for (let y = y0 - 1; y <= y1 + 1; y++)
        for (const x of [x0 - 1, x1 + 1]) {
          const t = tiles[idx(x, y)];
          if (t === T.COBBLE || t === T.ROAD) tiles[idx(x, y)] = T.SIDE;
        }
      for (let x = bx + 1; x <= bx + w - 1; x++) for (let y = by; y < by + h; y++) BV.add(x + ',' + y);
      for (let y = by + 1; y <= by + h - 1; y++) for (let x = bx; x < bx + w; x++) BH.add(x + ',' + y);
      PARKS.push(Object.assign({x0, y0, x1, y1, xm, ym, yb, kind: K, name: PN[np % PN.length]}, G));
      np++;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++)
          if (
            tiles[idx(x, y)] === T.GRASS &&
            pr() < palmD &&
            !(K === 'sports' && Math.pow((x + 0.5 - G.cx) / G.rx, 2) + Math.pow((y + 0.5 - G.cy) / G.ry, 2) < 1.05)
          )
            addPalm((x + 0.3 + pr() * 0.4) * TS, (y + 0.3 + pr() * 0.4) * TS);
    }
  }
  // superblocks: merge groups of blocks into one big building
  {
    const mr = mulberry(4242),
      order = [];
    for (let by = 0; by < BY; by++) for (let bx = 0; bx < BX; bx++) order.push([bx, by]);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(mr() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const SHAPES = [
      [2, 1],
      [1, 2],
      [2, 1],
      [1, 2],
      [2, 1],
      [1, 2],
      [2, 2],
      [2, 1]
    ];
    const MN = [
      'Cuartería',
      'Almacén',
      'Fábrica de Tabaco',
      'Hospital',
      'Escuela',
      'Hotel Plaza',
      'Mercantil',
      'Conservatorio',
      'Ministerio'
    ];
    let ml = BX * BY * 4;
    for (const [bx, by] of order) {
      if (mr() > 0.6) continue;
      const [w, h] = SHAPES[Math.floor(mr() * SHAPES.length)];
      if (bx + w > BX || by + h > BY) continue;
      let ok = true;
      for (let y = by; y < by + h && ok; y++)
        for (let x = bx; x < bx + w; x++)
          if (SP[x + ',' + y] || SUPERUSED[x + ',' + y]) {
            ok = false;
            break;
          }
      if (!ok) continue;
      for (let y = by; y < by + h; y++) for (let x = bx; x < bx + w; x++) SUPERUSED[x + ',' + y] = 1;
      const x0 = bx * P + 5,
        x1 = (bx + w - 1) * P + 12,
        y0 = by * P + 5,
        y1 = (by + h - 1) * P + 12,
        li = ml++,
        kind = Math.floor(mr() * 3);
      LOTW[li] = WALLS[Math.floor(mr() * WALLS.length)];
      LOTR[li] = kind === 0 ? '#b85c3f' : kind === 1 ? '#9aa3a8' : '#e3b8a3';
      LOTK[li] = kind === 0 ? 1 : 0;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          tiles[idx(x, y)] = T.BLDG;
          lotId[idx(x, y)] = li;
        }
      for (let x = x0 - 1; x <= x1 + 1; x++)
        for (const y of [y0 - 1, y1 + 1]) {
          const t = tiles[idx(x, y)];
          if (t === T.COBBLE || t === T.ROAD) tiles[idx(x, y)] = T.SIDE;
        }
      for (let y = y0 - 1; y <= y1 + 1; y++)
        for (const x of [x0 - 1, x1 + 1]) {
          const t = tiles[idx(x, y)];
          if (t === T.COBBLE || t === T.ROAD) tiles[idx(x, y)] = T.SIDE;
        }
      for (let x = bx + 1; x <= bx + w - 1; x++) for (let y = by; y < by + h; y++) BV.add(x + ',' + y);
      for (let y = by + 1; y <= by + h - 1; y++) for (let x = bx; x < bx + w; x++) BH.add(x + ',' + y);
      megas.push({x0, y0, x1, y1, kind, name: MN[Math.floor(mr() * MN.length)]});
    }
  }
  // sidewalk palms
  const pr = mulberry(99);
  for (let by = 0; by < BY; by++)
    for (let bx = 4; bx < BX; bx++) {
      if (SP[bx + ',' + by] && SP[bx + ',' + by].k !== 'capitolio') continue;
      if (pr() < 0.75) {
        const o = blockO(bx, by);
        addPalm(o.x + 0.5 * TS, o.y + (3 + Math.floor(pr() * 4) + 0.5) * TS);
        addPalm(o.x + 9.5 * TS, o.y + (3 + Math.floor(pr() * 4) + 0.5) * TS);
      }
    }
}
genMap();

/* paradas (bus-stop style pickup points) */
const PSPEC = [
  [4, 3, 'se', 'Capitolio'],
  [3, 3, 'se', 'Parque Central'],
  [1, 2, 'se', 'Plaza Vieja'],
  [2, 0, 'se', 'Plaza de Armas'],
  [0, BY, 'ne', 'Castillo de la Punta'],
  [BX, BY, 'nw', 'Hotel Nacional'],
  [7, 5, 'se', 'Gran Hotel'],
  [5, 6, 'se', 'La Bodeguita'],
  [9, 2, 'se', 'Estadio'],
  [6, 2, 'se', 'Mercado'],
  [9, 5, 'se', 'Parque del Lago'],
  [5, 5, 'se', 'Plaza del Cristo']
];
for (let i = 0; i <= BX; i++)
  for (let j = 0; j <= BY; j++) {
    if ((i + 2 * j) % 3 !== 0) continue;
    const c = i < BX && j < BY ? 'se' : i > 0 && j > 0 ? 'nw' : null;
    if (!c || PSPEC.some(p => p[0] === i && p[1] === j)) continue;
    PSPEC.push([i, j, c]);
  }
const paradas = PSPEC.map(([i, j, c, name]) => {
  let tx, ty;
  if (c === 'se') {
    tx = i * P + 4;
    ty = j * P + 4;
  } else if (c === 'sw') {
    tx = (i - 1) * P + 13;
    ty = j * P + 4;
  } else if (c === 'ne') {
    tx = i * P + 4;
    ty = (j - 1) * P + 13;
  } else {
    tx = (i - 1) * P + 13;
    ty = (j - 1) * P + 13;
  }
  return {
    i,
    j,
    tx,
    ty,
    x: (tx + 0.5) * TS,
    y: (ty + 0.5) * TS,
    name: name || HST[j] + ' y ' + VST[i],
    lm: !!name,
    q: []
  };
})
  .filter(p => tileAt(p.tx, p.ty) === T.SIDE)
  .map((p, n) => ((p.id = n), p));
PARKS.forEach(pk => {
  const tx = pk.x0 - 1,
    ty = pk.y0 - 1;
  if (tileAt(tx, ty) === T.SIDE)
    paradas.push({
      i: 0,
      j: 0,
      tx,
      ty,
      x: (tx + 0.5) * TS,
      y: (ty + 0.5) * TS,
      name: pk.name,
      lm: true,
      q: [],
      id: paradas.length
    });
});
