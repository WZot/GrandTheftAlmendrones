// The zoo animals: they walk around inside their pens instead of standing on the painted ground. Each animal picks a spot
// in its pen, walks there, rests and picks another. The pen floor, fence, pond and climbing frame are painted in
// 10-world-prerender.js; the animals themselves are drawn here every frame.
// Uses: PARKS (pk.pens, tile bounds), TS, CX, CY, VW, VH, S.anim, ctx. Called by: updateAnimals (update) and render.
/* ==================== zoo animals ==================== */
// Per kind: how many live in the pen, walking speed in px/s and the half-size (px) kept clear of the fence.
const ZOO_KINDS = {
  elephant: {n: 1, sp: 9, hw: 19, ht: 12, hb: 14, rest: [2, 6]},
  giraffe: {n: 1, sp: 13, hw: 12, ht: 22, hb: 15, rest: [2, 5]},
  flamingo: {n: 3, sp: 12, hw: 8, ht: 8, hb: 12, rest: [1, 4]},
  monkey: {n: 3, sp: 34, hw: 8, ht: 6, hb: 8, rest: [0.5, 2]}
};
// The animals of the current zoo: [{k, pen, x, y, tx, ty, wait, face, ph}], rebuilt when the map changes.
let zooAn = [],
  zooSplash = [],
  zooSrc = null;
/**
 * Creates the animals of a pen at random spots inside it. @param {Object} pen Pen {x0, y0, x1, y1, animal} in tiles.
 * Uses/changes: zooAn.
 */
function zooSpawn(pen) {
  const K = ZOO_KINDS[pen.animal];
  for (let i = 0; i < K.n; i++) {
    const p = zooSpot(pen, K);
    zooAn.push({
      k: pen.animal,
      pen,
      x: p.x,
      y: p.y,
      tx: p.x,
      ty: p.y,
      wait: rand(0, 3),
      face: Math.random() < 0.5 ? -1 : 1,
      ph: rand(0, 6)
    });
  }
}
/**
 * The flamingo pond of a pen: centre and radius in world pixels, kept inside the fence. @param {Object} pen Pen in tiles.
 * @returns {{x:number,y:number,r:number}}
 */
function zooPond(pen) {
  const h = ((pen.y1 - pen.y0 - 1) * TS) / 2;
  return {
    x: ((pen.x0 + pen.x1 + 1) / 2) * TS - 6,
    y: ((pen.y0 + pen.y1 + 1) / 2) * TS + 1,
    r: Math.max(8, Math.min(17, h - 5))
  };
}
/**
 * A random spot inside a pen, far enough from the fence for the animal to fit. @param {Object} pen @param {Object} K Entry of ZOO_KINDS.
 * @returns {{x:number,y:number}} World position of the animal's anchor point.
 */
function zooSpot(pen, K) {
  if (pen.animal === 'flamingo' && Math.random() < 0.6) {
    const pd = zooPond(pen),
      an = rand(0, 6.28),
      rr = rand(0, pd.r - 5);
    return {x: pd.x + Math.cos(an) * rr - 3, y: pd.y + Math.sin(an) * rr * 0.8 + 6};
  }
  const x0 = (pen.x0 + 1) * TS + K.hw,
    x1 = (pen.x1 + 0) * TS - K.hw,
    y0 = (pen.y0 + 1) * TS + K.ht,
    y1 = (pen.y1 + 0) * TS - K.hb;
  return {x: x1 > x0 ? rand(x0, x1) : (x0 + x1) / 2, y: y1 > y0 ? rand(y0, y1) : (y0 + y1) / 2};
}
/**
 * Moves every zoo animal: walk toward the chosen spot, rest on arrival, then pick a new spot. Monkeys also dart about.
 * @param {number} dt Seconds. Uses/changes: zooAn, zooSrc.
 */
function updateZoo(dt) {
  const pk = PARKS.find(p => p.kind === 'zoo');
  if (!pk) return;
  if (zooSrc !== pk) {
    zooSrc = pk;
    zooAn = [];
    zooSplash = [];
    for (const pen of pk.pens || []) zooSpawn(pen);
  }
  for (let i = zooSplash.length - 1; i >= 0; i--) {
    zooSplash[i].t += dt;
    if (zooSplash[i].t > 0.9) zooSplash.splice(i, 1);
  }
  for (const a of zooAn) {
    const K = ZOO_KINDS[a.k];
    if (a.k === 'flamingo') {
      // a resting flamingo dips its head now and then; in the pond that makes a splash
      const dip = !a.moving && Math.sin(S.anim * 0.9 + a.ph * 3) > 0.55;
      if (dip && !a.dipped) {
        const pd = zooPond(a.pen);
        if (Math.hypot(a.x - pd.x, a.y - pd.y) < pd.r - 1) zooSplash.push({x: a.x + 8 * a.face, y: a.y + 4, t: 0});
      }
      a.dipped = dip;
    }
    if (a.wait > 0) {
      a.wait -= dt;
      a.moving = false;
      continue;
    }
    const dx = a.tx - a.x,
      dy = a.ty - a.y,
      d = Math.hypot(dx, dy);
    if (d < 2) {
      a.wait = rand(K.rest[0], K.rest[1]);
      const p = zooSpot(a.pen, K);
      a.tx = p.x;
      a.ty = p.y;
      a.moving = false;
      continue;
    }
    const v = K.sp * dt;
    a.x += (dx / d) * Math.min(v, d);
    a.y += (dy / d) * Math.min(v, d);
    if (Math.abs(dx) > 1.5) a.face = dx > 0 ? 1 : -1;
    a.moving = true;
    a.ph += dt * (a.k === 'monkey' ? 9 : a.k === 'flamingo' ? 5 : 3.2);
  }
}
/**
 * Draws one zoo animal at screen position (sx, sy), facing left or right. Walking moves the legs, the elephant's trunk and the
 * giraffe's neck; flamingos stand on one leg and dip their heads when resting; monkeys hop.
 * @param {Object} a Animal from zooAn. @param {number} sx Screen x of its anchor. @param {number} sy Screen y of its anchor.
 */
function drawZooAnimal(a, sx, sy) {
  const f = a.face,
    mv = a.moving,
    st = Math.floor(a.ph) % 2,
    R = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(sx + (f > 0 ? x : -x - w), sy + y, w, h);
    };
  if (a.k === 'elephant') {
    const grey = '#8d939a',
      sw = mv ? Math.round(Math.sin(a.ph * 1.5)) : Math.round(Math.sin(S.anim * 1.2 + a.ph)),
      bob = mv && st ? 1 : 0;
    R(-12, 14, 28, 2, 'rgba(20,10,30,.25)');
    R(-14, -8 + bob, 22, 14, grey);
    R(-14, -8 + bob, 22, 2, '#a5abb2');
    R(6, -9 + bob, 10, 11, grey);
    R(2, -8 + bob, 6, 8, '#a5abb2');
    R(14 + sw, 1 + bob, 3, 10, grey);
    R(13 + sw, 2 + bob, 1, 4, '#fff');
    R(12, -6 + bob, 2, 2, '#111');
    [-12, -5, 2].forEach((lx, k) =>
      R(lx, 6 + bob + (mv && (k + st) % 2 ? -1 : 0), 4, 6 - (mv && (k + st) % 2 ? 1 : 0), '#7d838a')
    );
    R(-16, -4 + bob, 2, 7, grey);
  } else if (a.k === 'giraffe') {
    const nk = mv ? Math.round(Math.sin(a.ph * 1.5)) : 0,
      bob = mv && st ? 1 : 0;
    R(-10, 14, 24, 2, 'rgba(20,10,30,.25)');
    R(-10, -2 + bob, 16, 7, '#e8b84a');
    R(4 + nk, -18 + bob, 4, 17, '#e8b84a');
    R(3 + nk, -21 + bob, 8, 5, '#e8b84a');
    R(9 + nk, -19 + bob, 2, 2, '#111');
    R(4 + nk, -23 + bob, 1, 3, '#9a5a1a');
    R(7 + nk, -23 + bob, 1, 3, '#9a5a1a');
    [-9, -5, 1, 4].forEach((lx, k) => R(lx, 5 + bob, 2, 9 - (mv && (k + st) % 2 ? 2 : 0), '#d9a43a'));
    [
      [-8, 0],
      [-3, 1],
      [2, -1],
      [5, -8],
      [5, -13],
      [-1, 3]
    ].forEach(([x, y]) => R(x, y + bob, 2, 2, '#9a5a1a'));
  } else if (a.k === 'flamingo') {
    const rest = !mv,
      dip = rest && Math.sin(S.anim * 0.9 + a.ph * 3) > 0.55,
      one = rest && Math.sin(S.anim * 0.4 + a.ph) > 0;
    R(0, 12, 9, 2, 'rgba(20,10,30,.2)');
    R(0, 0, 7, 4, '#ff7aa2');
    if (dip) {
      R(5, -1, 1, 4, '#ff7aa2');
      R(5, 3, 3, 2, '#ff7aa2');
      R(8, 3, 1, 1, '#222');
    } else {
      R(5, -6, 1, 7, '#ff7aa2');
      R(5, -7, 3, 2, '#ff7aa2');
      R(8, -6, 1, 1, '#222');
    }
    R(3, 4, 1, 8 - (mv && st ? 1 : 0), '#ff9ac0');
    if (!one) R(5, 4, 1, 8 - (mv && !st ? 1 : 0), '#ff9ac0');
  } else if (a.k === 'monkey') {
    const hop = mv ? -Math.abs(Math.round(Math.sin(a.ph) * 3)) : 0,
      wag = Math.round(Math.sin(S.anim * 3 + a.ph));
    R(0, 7, 8, 2, 'rgba(20,10,30,.2)');
    R(0, hop, 6, 6, '#7a4a2a');
    R(1, hop - 4, 5, 4, '#8a5a3a');
    R(2, hop - 3, 3, 3, '#e0b48c');
    R(2, hop - 3, 1, 1, '#111');
    R(-4, hop + 1 + wag, 4, 1, '#7a4a2a');
    R(-4, hop + 1 + wag, 1, 3, '#7a4a2a');
  }
}
/**
 * Draws all zoo animals that are on screen, lower ones in front of higher ones.
 * Uses: zooAn, CX, CY, VW, VH.
 */
function drawZoo() {
  if (!zooAn.length) return;
  const list = zooAn.filter(a => a.x - CX > -40 && a.x - CX < VW + 40 && a.y - CY > -40 && a.y - CY < VH + 40);
  list.sort((p, q) => p.y - q.y);
  for (const a of list) drawZooAnimal(a, Math.round(a.x - CX), Math.round(a.y - CY));
  // splashes: two ripples spreading over the water and a few droplets that jump up and fall back
  for (const sp of zooSplash) {
    const x = Math.round(sp.x - CX),
      y = Math.round(sp.y - CY),
      k = sp.t / 0.9;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - k)).toFixed(2) + ')';
    ctx.lineWidth = 1;
    for (const o of [0, 0.3]) {
      const r = Math.max(0, k - o) * 11;
      if (r > 0.5) {
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.5, 0, 0, 7);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(235,250,255,' + (1 - k).toFixed(2) + ')';
    [-4, -1, 2, 4].forEach((dx, i) => {
      const h = Math.sin(Math.min(1, sp.t / 0.5) * Math.PI) * (5 + i);
      if (sp.t < 0.5) ctx.fillRect(x + dx + Math.round(dx * k * 2), y - Math.round(h), 1, 1 + (i % 2));
    });
  }
}
