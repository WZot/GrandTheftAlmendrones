// The zoo animals: they walk around inside their pens instead of standing on the painted ground. Each animal picks a spot
// in its pen, walks there, rests and picks another. The pen floor, fence, pond and climbing frame are painted in
// 10-world-prerender.js; the animals themselves are drawn here every frame.
// Uses: PARKS (pk.pens, tile bounds), TS, CX, CY, VW, VH, S.anim, ctx. Called by: updateAnimals (update) and render.
/* ==================== zoo animals ==================== */
// Per kind: how many live in the pen, walking speed in px/s and the half-size (px) kept clear of the fence.
const ZOO_KINDS = {
  elephant: {n: 1, sp: 9, hw: 19, ht: 12, hb: 14, rest: [3, 9]},
  giraffe: {n: 1, sp: 13, hw: 12, ht: 22, hb: 15, rest: [3, 8]},
  flamingo: {n: 3, sp: 12, hw: 8, ht: 8, hb: 12, rest: [2, 7]},
  monkey: {n: 3, sp: 34, hw: 8, ht: 6, hb: 8, rest: [1, 4]}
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
    p.pond = false;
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
  const h = ((pen.y1 - pen.y0 - 1) * TS) / 2,
    w = (pen.x1 - pen.x0 - 1) * TS,
    cx = ((pen.x0 + pen.x1 + 1) / 2) * TS,
    // elephant: left side; giraffe: right side; monkeys: left of the climbing frame; flamingos: middle
    off =
      pen.animal === 'elephant'
        ? -w * 0.3
        : pen.animal === 'giraffe'
          ? w * 0.27
          : pen.animal === 'monkey'
            ? -w * 0.3
            : -6,
    mx = pen.animal === 'flamingo' ? 17 : pen.animal === 'giraffe' ? 16 : 14;
  return {x: cx + off, y: ((pen.y0 + pen.y1 + 1) / 2) * TS + 1, r: Math.max(8, Math.min(mx, h - 4))};
}
/**
 * The feeding station of a pen: position (world pixels) and the side (+1 right, -1 left) the animal stands on to reach it.
 * It lies on the opposite side of the pen from the pond. @param {Object} pen Pen in tiles. @returns {{x:number,y:number,dir:number}}
 */
function zooFeeder(pen) {
  const w = (pen.x1 - pen.x0 - 1) * TS,
    dir = pen.animal === 'giraffe' ? -1 : 1;
  return {x: ((pen.x0 + pen.x1 + 1) / 2) * TS + dir * w * 0.3, y: ((pen.y0 + pen.y1 + 1) / 2) * TS + 1, dir};
}
/**
 * The two tall trees in the giraffe pen, where it browses the leaves. @param {Object} pen Pen in tiles.
 * @returns {{x:number,y:number}[]} Positions of the trunk bases in world pixels.
 */
function zooTrees(pen) {
  const cx = ((pen.x0 + pen.x1 + 1) / 2) * TS,
    cy = ((pen.y0 + pen.y1 + 1) / 2) * TS + 1;
  return [
    {x: cx - 10, y: cy + 10},
    {x: cx + 8, y: cy - 4}
  ];
}
/**
 * The monkeys' tyre swing, hanging in the middle of the climbing frame. @param {Object} pen Pen in tiles.
 * @returns {{x:number,y:number}} World position of the rope's top.
 */
function zooSwing(pen) {
  return {x: ((pen.x0 + pen.x1 + 1) / 2) * TS, y: ((pen.y0 + pen.y1 + 1) / 2) * TS - 9};
}
/**
 * A random spot inside a pen, far enough from the fence for the animal to fit. @param {Object} pen @param {Object} K Entry of ZOO_KINDS.
 * @returns {{x:number,y:number}} World position of the animal's anchor point.
 */
function zooSpot(pen, K) {
  const pd = zooPond(pen);
  // Each special action gets roughly 10 to 15 percent of an animal's time; the rest is walking about and hanging around.
  const q = Math.random(),
    side = pd.x < ((pen.x0 + pen.x1 + 1) / 2) * TS ? 1 : -1, // the animal stands on this side of the pond and faces it
    fd = zooFeeder(pen),
    P = {elephant: [0.3, 0.3], giraffe: [0.28, 0.28], flamingo: [0.25, 0.25], monkey: [0.14, 0.14]}[pen.animal],
    sw = zooSwing(pen);
  // the feeding station: stand beside it facing it
  const feed = () => ({
    x: fd.x - fd.dir * (pen.animal === 'flamingo' ? 8 : pen.animal === 'monkey' ? -2 : 20),
    y: fd.y + (pen.animal === 'giraffe' ? 4 : pen.animal === 'elephant' ? -3 : pen.animal === 'monkey' ? 7 : -2),
    feed: true,
    face: fd.dir
  });
  if (pen.animal === 'flamingo') {
    if (q < P[0]) {
      const an = rand(0, 6.28),
        rr = rand(0, pd.r - 5);
      return {x: pd.x + Math.cos(an) * rr - 3, y: pd.y + Math.sin(an) * rr * 0.8 + 6, pond: true};
    }
    if (q < P[0] + P[1]) return feed();
  } else if (pen.animal === 'monkey') {
    if (q < P[0]) {
      const an = rand(0, 6.28),
        rr = rand(0, pd.r - 6);
      return {x: pd.x + Math.cos(an) * rr, y: pd.y + Math.sin(an) * rr * 0.7 + 2, pond: true};
    }
    if (q < P[0] + 0.14) return {x: sw.x - 3, y: sw.y + 7, swing: true};
    if (q < P[0] + 0.28) return feed();
  } else if (pen.animal === 'giraffe') {
    if (q < 0.22) return {x: pd.x + side * (pd.r + 14), y: pd.y - 5, pond: true, face: -side};
    if (q < 0.42) return feed();
    if (q < 0.64) {
      // browsing the leaves of the first tall tree
      const tr = zooTrees(pen)[0];
      return {x: tr.x - 14, y: tr.y - 2, feed: true, face: 1};
    }
  } else {
    if (q < P[0]) return {x: pd.x + side * (pd.r + 16), y: pd.y - 4, pond: true, face: -side};
    if (q < P[0] + P[1]) return feed();
  }
  const x0 = (pen.x0 + 1) * TS + K.hw,
    x1 = (pen.x1 + 0) * TS - K.hw,
    y0 = (pen.y0 + 1) * TS + K.ht,
    y1 = (pen.y1 + 0) * TS - K.hb;
  return {x: x1 > x0 ? rand(x0, x1) : (x0 + x1) / 2, y: y1 > y0 ? rand(y0, y1) : (y0 + y1) / 2};
}
/**
 * Runs the pond action of an elephant (drink for 2.2 s, then spray water for 1.8 s) or a monkey (splash about for 2.8 s), and
 * makes the splashes. @param {Object} a Animal in an action. @param {number} dt Seconds. Uses/changes: zooSplash.
 */
function zooAct(a, dt) {
  a.at += dt;
  a.splT -= dt;
  a.moving = false;
  const next = () => {
    a.act = null;
    a.wait = rand(0.5, 3);
    const p = zooSpot(a.pen, ZOO_KINDS[a.k]);
    a.tx = p.x;
    a.ty = p.y;
    a.pondTo = !!p.pond;
    a.swingTo = !!p.swing;
    a.feedTo = !!p.feed;
    a.tface = p.face || 0;
  };
  if (a.act === 'eat') {
    if (a.at > 3.2) next();
  } else if (a.k === 'elephant') {
    if (a.act === 'drink') {
      if (a.splT <= 0) {
        zooSplash.push({x: a.x + a.face * 20, y: a.y + 10, t: 0, s: 0.6});
        a.splT = 0.7;
      }
      if (a.at > 2.2) {
        a.act = 'spray';
        a.at = 0;
        a.splT = 0;
      }
    } else {
      // the jet leaves the raised trunk and lands about 44 px ahead
      if (a.splT <= 0) {
        zooSplash.push({x: a.x + a.face * 46, y: a.y + 12, t: 0, s: 0.9});
        a.splT = 0.35;
      }
      if (a.at > 1.8) next();
    }
  } else if (a.k === 'giraffe') {
    if (a.splT <= 0) {
      zooSplash.push({x: a.x + a.face * 17, y: a.y + 9, t: 0, s: 0.5});
      a.splT = 0.9;
    }
    if (a.at > 3.2) next();
  } else if (a.act === 'swing') {
    // riding the tyre swing: the monkey sits in it and swings to and fro
    const sw = zooSwing(a.pen);
    a.x = sw.x - 3 + Math.sin(a.at * 4) * 6;
    a.y = sw.y + 7;
    if (a.at > 3.5) next();
  } else {
    if (a.splT <= 0) {
      zooSplash.push({x: a.x + rand(-5, 5), y: a.y + rand(2, 6), t: 0, s: 0.8});
      a.splT = 0.3;
    }
    a.ph += dt * 9;
    if (a.at > 2.8) next();
  }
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
  // at night the animals lie down and sleep where they are, and wake with the morning light
  const night = lightAt(hourNow()).n > 0.7;
  for (const a of zooAn) {
    const K = ZOO_KINDS[a.k];
    if (night && a.act !== 'sleep' && !(a.act && a.at < 6)) {
      a.act = 'sleep';
      a.at = 0;
      a.moving = false;
    }
    if (a.act === 'sleep') {
      a.at += dt;
      if (!night) {
        a.act = null;
        a.wait = rand(0, 4);
        a.moving = false;
      }
      continue;
    }
    if (a.k === 'flamingo') {
      // a resting flamingo dips its head now and then; in the pond that makes a splash
      const dip = !a.moving && Math.sin(S.anim * 0.9 + a.ph * 3) > 0.55;
      if (dip && !a.dipped) {
        const pd = zooPond(a.pen);
        if (Math.hypot(a.x - pd.x, a.y - pd.y) < pd.r - 1) zooSplash.push({x: a.x + 8 * a.face, y: a.y + 4, t: 0});
      }
      a.dipped = dip;
    }
    if (a.act) {
      zooAct(a, dt);
      continue;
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
      a.moving = false;
      if ((a.pondTo && a.k !== 'flamingo') || a.swingTo || a.feedTo) {
        // arrived at the pond or the swing: the elephant drinks and then sprays, the giraffe drinks, the monkey splashes or swings
        a.act = a.swingTo ? 'swing' : a.feedTo ? 'eat' : a.k === 'monkey' ? 'splash' : 'drink';
        a.at = 0;
        a.splT = 0;
        a.pondTo = a.swingTo = a.feedTo = false;
        if (a.tface) a.face = a.tface;
        continue;
      }
      a.wait = rand(K.rest[0], K.rest[1]);
      const p = zooSpot(a.pen, K);
      a.tx = p.x;
      a.ty = p.y;
      a.pondTo = !!p.pond;
      a.swingTo = !!p.swing;
      a.feedTo = !!p.feed;
      a.tface = p.face || 0;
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
 * Draws a sleeping animal lying down (elephant, giraffe and monkey) or standing on one leg with its head tucked (flamingo),
 * with drifting Zs. @param {Object} a Animal. @param {Function} R Flipping rectangle helper of drawZooAnimal.
 * @param {number} sx Screen x. @param {number} sy Screen y.
 */
function zooSleepPose(a, R, sx, sy) {
  const br = Math.round(Math.sin(S.anim * 1.5 + a.ph)); // slow breathing
  if (a.k === 'elephant') {
    const grey = '#8d939a';
    R(-16, 14, 34, 2, 'rgba(20,10,30,.25)');
    R(-15, -2 + br, 24, 14, grey);
    R(-15, -2 + br, 24, 2, '#a5abb2');
    R(7, 3, 10, 9, grey);
    R(3, 4, 6, 6, '#a5abb2');
    R(15, 9, 7, 3, grey);
    R(12, 6, 3, 1, '#111');
    R(-12, 10, 7, 3, '#7d838a');
  } else if (a.k === 'giraffe') {
    R(-12, 14, 28, 2, 'rgba(20,10,30,.25)');
    R(-11, 4 + br, 17, 8, '#e8b84a');
    [
      [-8, 6],
      [-2, 8],
      [3, 6]
    ].forEach(([x, y]) => R(x, y + br, 2, 2, '#9a5a1a'));
    R(5, 6, 4, 4, '#e8b84a');
    R(8, 8, 8, 4, '#e8b84a');
    R(13, 9, 1, 1, '#111');
    R(-9, 11, 14, 3, '#d9a43a');
  } else if (a.k === 'flamingo') {
    R(0, 12, 9, 2, 'rgba(20,10,30,.2)');
    R(0, 0, 7, 4, '#ff7aa2');
    R(5, 0, 3, 3, '#ff7aa2');
    R(7, 1, 1, 1, '#c0305a');
    R(3, 4, 1, 8, '#ff9ac0');
  } else {
    R(0, 7, 8, 2, 'rgba(20,10,30,.2)');
    R(-1, 2 + br, 8, 5, '#7a4a2a');
    R(3, 0, 4, 4, '#8a5a3a');
    R(4, 1, 2, 2, '#e0b48c');
    R(-3, 5, 3, 1, '#7a4a2a');
  }
  // drifting Zs
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  for (let k = 0; k < 2; k++) {
    const u = (S.anim * 0.45 + k * 0.5 + a.ph * 0.1) % 1;
    ctx.globalAlpha = 1 - u;
    ctx.fillText('z', sx + 6 * a.face + Math.round(u * 6), sy - 6 - Math.round(u * 14));
  }
  ctx.globalAlpha = 1;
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
  if (a.act === 'sleep') {
    zooSleepPose(a, R, sx, sy);
    return;
  }
  if (a.k === 'elephant') {
    const grey = '#8d939a',
      sw = mv ? Math.round(Math.sin(a.ph * 1.5)) : Math.round(Math.sin(S.anim * 1.2 + a.ph)),
      bob = mv && st ? 1 : 0;
    R(-12, 14, 28, 2, 'rgba(20,10,30,.25)');
    R(-14, -8 + bob, 22, 14, grey);
    R(-14, -8 + bob, 22, 2, '#a5abb2');
    R(6, -9 + bob, 10, 11, grey);
    R(2, -8 + bob, 6, 8, '#a5abb2');
    if (a.act === 'drink' || a.act === 'eat') {
      // trunk down and forward into the pond (or the feeder), sucking up water
      R(14, 1, 3, 9, grey);
      R(16, 9, 5, 3, grey);
      R(20, 10, 2, 2, '#8a8f96');
    } else if (a.act === 'spray') {
      // trunk raised: a jet of water arcs out of the tip and falls ahead
      R(14, -6, 3, 8, grey);
      R(16, -8, 4, 3, grey);
      for (let i = 0; i < 9; i++) {
        const u = (S.anim * 2.4 + i / 9) % 1,
          jx = 20 + u * 28,
          jy = -8 - 14 * u + 30 * u * u;
        R(Math.round(jx), Math.round(jy), 2, 1, i % 2 ? '#bfeaff' : '#7cd0e0');
      }
    } else R(14 + sw, 1 + bob, 3, 10, grey);
    if (!a.act) R(13 + sw, 2 + bob, 1, 4, '#fff');
    R(12, -6 + bob, 2, 2, '#111');
    [-12, -5, 2].forEach((lx, k) =>
      R(lx, 6 + bob + (mv && (k + st) % 2 ? -1 : 0), 4, 6 - (mv && (k + st) % 2 ? 1 : 0), '#7d838a')
    );
    R(-16, -4 + bob, 2, 7, grey);
  } else if (a.k === 'giraffe') {
    const nk = mv ? Math.round(Math.sin(a.ph * 1.5)) : a.act === 'eat' ? Math.round(Math.sin(S.anim * 6)) : 0,
      bob = mv && st ? 1 : 0;
    R(-10, 14, 24, 2, 'rgba(20,10,30,.25)');
    R(-10, -2 + bob, 16, 7, '#e8b84a');
    if (a.act === 'drink') {
      // front legs apart, the neck bent down and forward and the head at the water
      R(4, -8, 4, 8, '#e8b84a');
      R(7, -2, 4, 8, '#e8b84a');
      R(10, 4, 7, 5, '#e8b84a');
      R(15, 5, 2, 2, '#111');
      R(10, 3, 1, 2, '#9a5a1a');
    } else {
      R(4 + nk, -18 + bob, 4, 17, '#e8b84a');
      R(3 + nk, -21 + bob, 8, 5, '#e8b84a');
      R(9 + nk, -19 + bob, 2, 2, '#111');
      R(4 + nk, -23 + bob, 1, 3, '#9a5a1a');
      R(7 + nk, -23 + bob, 1, 3, '#9a5a1a');
    }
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
      dip = a.act === 'eat' ? Math.sin(S.anim * 5) > -0.2 : rest && Math.sin(S.anim * 0.9 + a.ph * 3) > 0.55,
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
    if (a.act === 'swing') {
      // sitting in the tyre, one arm up on the rope
      R(0, 0, 6, 5, '#7a4a2a');
      R(1, -4, 5, 4, '#8a5a3a');
      R(2, -3, 3, 3, '#e0b48c');
      R(2, -3, 1, 1, '#111');
      R(6, -6, 1, 4, '#7a4a2a');
      return;
    }
    if (a.act) {
      // splashing: bobbing in the water with both arms up and flicking drops
      const up = Math.round(Math.sin(a.ph) * 2);
      R(0, 2 + up, 6, 4, '#7a4a2a');
      R(1, -2 + up, 5, 4, '#8a5a3a');
      R(2, -1 + up, 3, 3, '#e0b48c');
      R(2, -1 + up, 1, 1, '#111');
      R(-1, -3 + up, 1, 3, '#7a4a2a');
      R(6, -3 + up, 1, 3, '#7a4a2a');
      R(-2, 5 + up, 10, 2, 'rgba(124,208,224,.75)');
      return;
    }
    R(0, hop, 6, 6, '#7a4a2a');
    if (a.act === 'eat') R(5, hop - 3 + (Math.sin(S.anim * 7) > 0 ? 0 : 2), 1, 3, '#7a4a2a');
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
  // the tyre swings hang in the monkey pens; one with a rider swings wide
  for (const pen of zooSrc ? zooSrc.pens || [] : []) {
    if (pen.animal !== 'monkey') continue;
    const sw = zooSwing(pen),
      rider = zooAn.find(m => m.pen === pen && m.act === 'swing'),
      off = rider ? Math.sin(rider.at * 4) * 6 : Math.sin(S.anim * 1.2) * 1.5,
      x = Math.round(sw.x - CX),
      y = Math.round(sw.y - CY);
    if (x < -30 || x > VW + 30 || y < -30 || y > VH + 30) continue;
    ctx.fillStyle = '#c9b78a';
    ctx.fillRect(x + Math.round(off * 0.5), y, 1, 6);
    ctx.fillStyle = '#222';
    ctx.fillRect(x + Math.round(off) - 4, y + 6, 9, 5);
    ctx.fillStyle = '#5a5a60';
    ctx.fillRect(x + Math.round(off) - 2, y + 7, 5, 3);
  }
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
      const r = Math.max(0, k - o) * 11 * (sp.s || 1);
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
