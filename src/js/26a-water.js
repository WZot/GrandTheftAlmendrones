// Living water: animated fountains in the plaza parks, fish that jump in the park lakes, and shark fins, jumping dolphins and the
// odd shark breach in the open sea. Everything here is only drawn, nothing collides with it and nothing is saved.
// Uses: ctx, CX, CY, VW, VH, S, PARKS, tileAt, T, TS, MCH, rand, ri, pick. Called from: 36-main.js (updateWater each frame),
// 32-render.js (drawWater, after the sea shimmer so cars and people are drawn over it).
/* ==================== water life ==================== */
// Live water creatures and ripples. Entries: {k:'rip'|'drop'|'fish'|'fin'|'jump', x, y, ...} in world pixels.
const wlife = [];
// Seconds until the next try at starting a fish jump, a shark fin and a dolphin pod.
let wFishT = 1,
  wSharkT = 6,
  wDolT = 4;
/**
 * Tells whether a world point is water (park lake or sea).
 * @param {number} x World x. @param {number} y World y. @returns {boolean}
 */
const isWater = (x, y) => tileAt(Math.floor(x / TS), Math.floor(y / TS)) === T.SEA;
/**
 * Tells whether a world point is water with water all around it (so a fin does not cut across the beach).
 * @param {number} x World x. @param {number} y World y. @param {number} r Radius in px. @returns {boolean}
 */
const deepWater = (x, y, r) =>
  isWater(x, y) && isWater(x + r, y) && isWater(x - r, y) && isWater(x, y + r) && isWater(x, y - r);
/**
 * Looks for a random water spot inside the view.
 * @param {boolean} ocean True for the open sea, false for park lakes and pools. @param {number} r Needed clearance in px.
 * @returns {{x:number,y:number}|null} A spot, or null after 14 tries. Uses: CX, CY, VW, VH.
 */
function waterSpot(ocean, r) {
  for (let i = 0; i < 14; i++) {
    const x = CX + rand(0, VW),
      y = CY + rand(0, VH);
    if (y < 0 || x < 0) continue;
    if (ocean !== y / TS > MCH + 0.5) continue;
    if (deepWater(x, y, r)) return {x, y};
  }
  return null;
}
/**
 * Adds an expanding ripple ring. @param {number} x World x. @param {number} y World y. @param {number} r Final radius in px.
 */
function ripple(x, y, r) {
  wlife.push({k: 'rip', x, y, t: 0, max: 0.9 + r * 0.04, r});
}
/**
 * Adds a splash: a ripple and a few water drops that fly up and fall back.
 * @param {number} x World x. @param {number} y World y. @param {number} n Number of drops. @param {number} r Ripple radius.
 */
function splash(x, y, n, r) {
  ripple(x, y, r);
  for (let i = 0; i < n; i++) wlife.push({k: 'drop', x, y, vx: rand(-14, 14), vz: rand(22, 44), z: 0, t: 0, max: 0.9});
}
/**
 * Starts a fish jumping out of a lake: it leaps in an arc of 14 px and lands with a splash.
 * @param {number} x World x. @param {number} y World y.
 */
function startFish(x, y) {
  const a = rand(0, Math.PI * 2);
  wlife.push({
    k: 'fish',
    x,
    y,
    a,
    t: 0,
    max: rand(0.65, 0.9),
    h: rand(6, 10),
    d: rand(10, 16),
    col: pick(['#e8d05a', '#e8863a', '#cfd8dc', '#ff7a9a'])
  });
  splash(x, y, 3, 5);
}
/**
 * Starts a shark fin cruising slowly through the sea for 9 to 14 seconds; sometimes the shark breaches in the middle.
 * @param {number} x World x. @param {number} y World y.
 */
function startShark(x, y) {
  wlife.push({
    k: 'fin',
    x,
    y,
    a: rand(0, Math.PI * 2),
    t: 0,
    max: rand(9, 14),
    wk: 0,
    breach: Math.random() < 0.3
  });
}
/**
 * Starts a pod of 2 or 3 dolphins that swim in one direction and leap out of the water several times.
 * @param {number} x World x. @param {number} y World y.
 * @param {{big?:boolean, col?:string, belly?:string, jumps?:number, a?:number}} [o] Overrides: a breaching shark is big and grey.
 */
function startDolphins(x, y, o) {
  o = o || {};
  const a = o.a != null ? o.a : rand(0, Math.PI * 2),
    n = o.big ? 1 : ri(2, 3);
  for (let i = 0; i < n; i++)
    wlife.push({
      k: 'jump',
      x: x + Math.cos(a + 1.6) * i * 18,
      y: y + Math.sin(a + 1.6) * i * 18,
      a,
      v: o.big ? 46 : 38,
      t: -i * 0.35,
      per: o.big ? 1.9 : 1.5,
      jumps: o.jumps || ri(2, 4),
      big: !!o.big,
      col: o.col || '#6f8fa8',
      belly: o.belly || '#dfe9ee',
      jt: 0
    });
}
/**
 * Advances the water life: starts new fish, fins and dolphins near the view now and then, and moves the existing ones.
 * @param {number} dt Seconds. Uses/changes: wlife, wFishT, wSharkT, wDolT.
 */
function updateWater(dt) {
  if (S.mode !== 'play' && S.mode !== 'title') return;
  wFishT -= dt;
  wSharkT -= dt;
  wDolT -= dt;
  const count = k => wlife.reduce((n, e) => n + (e.k === k ? 1 : 0), 0);
  if (wFishT <= 0) {
    wFishT = rand(0.9, 2.6);
    const p = count('fish') < 3 && waterSpot(false, 5);
    if (p) startFish(p.x, p.y);
  }
  if (wSharkT <= 0) {
    wSharkT = rand(16, 32);
    const p = !count('fin') && waterSpot(true, 24);
    if (p) startShark(p.x, p.y);
  }
  if (wDolT <= 0) {
    wDolT = rand(18, 36);
    const p = !count('jump') && waterSpot(true, 24);
    if (p) startDolphins(p.x, p.y);
  }
  for (let i = wlife.length - 1; i >= 0; i--) {
    const e = wlife[i];
    e.t += dt;
    if (e.k === 'fin') {
      // Slow lazy turns; the shark turns away from the shore. Leaves a small wake.
      e.a += Math.sin(e.t * 0.7 + e.max) * 0.25 * dt;
      const nx = e.x + Math.cos(e.a) * 24 * dt,
        ny = e.y + Math.sin(e.a) * 24 * dt;
      if (deepWater(nx, ny, 14)) {
        e.x = nx;
        e.y = ny;
      } else e.a += Math.PI * 0.5 * dt * 6;
      e.wk -= dt;
      if (e.wk <= 0) {
        e.wk = 0.45;
        wlife.push({k: 'rip', x: e.x - Math.cos(e.a) * 7, y: e.y - Math.sin(e.a) * 7, t: 0, max: 1, r: 4});
      }
      if (e.breach && e.t > e.max * 0.5) {
        e.breach = false;
        startDolphins(e.x, e.y, {big: true, col: '#5b6773', belly: '#cfd6dc', jumps: 1, a: e.a});
        e.t += 2;
      }
      if (e.t >= e.max) wlife.splice(i, 1);
    } else if (e.k === 'jump') {
      if (e.t < 0) continue;
      const ph = e.t % e.per,
        jd = e.per * 0.7;
      e.jt = ph < jd ? ph / jd : -1; // 0..1 while in the air, -1 under water
      const sp = e.jt >= 0 ? e.v * 1.3 : e.v * 0.6,
        nx = e.x + Math.cos(e.a) * sp * dt,
        ny = e.y + Math.sin(e.a) * sp * dt;
      if (isWater(nx, ny)) {
        e.x = nx;
        e.y = ny;
      } else e.t = e.per * e.jumps + 1;
      const cyc = Math.floor(e.t / e.per),
        was = e.cyc == null ? -1 : e.cyc;
      if (cyc !== was) {
        e.cyc = cyc;
        if (cyc < e.jumps) splash(e.x, e.y, e.big ? 8 : 4, e.big ? 12 : 7);
      }
      if (e.jt >= 0 && e.landed) e.landed = false;
      if (e.jt < 0 && !e.landed && e.t > 0) {
        e.landed = true;
        splash(e.x, e.y, e.big ? 8 : 4, e.big ? 12 : 7);
      }
      if (e.t >= e.per * e.jumps) wlife.splice(i, 1);
    } else if (e.k === 'fish') {
      if (e.t >= e.max) {
        splash(e.x + Math.cos(e.a) * e.d, e.y + Math.sin(e.a) * e.d, 3, 5);
        wlife.splice(i, 1);
      }
    } else if (e.k === 'drop') {
      e.z += e.vz * dt;
      e.vz -= 120 * dt;
      e.x += e.vx * dt;
      if (e.z < 0 || e.t >= e.max) wlife.splice(i, 1);
    } else if (e.t >= e.max) wlife.splice(i, 1);
  }
  if (wlife.length > 140) wlife.splice(0, wlife.length - 140);
}
/**
 * Draws a dolphin or shark body (facing right) at the origin of the current transform.
 * @param {string} col Body colour. @param {string} belly Belly colour.
 */
function drawJumper(col, belly) {
  ctx.fillStyle = col;
  ctx.fillRect(-6, -2, 11, 4);
  ctx.fillRect(5, -1, 3, 2);
  ctx.fillRect(-9, -3, 3, 2);
  ctx.fillRect(-9, 1, 3, 2);
  ctx.fillRect(-1, -4, 2, 2);
  ctx.fillStyle = belly;
  ctx.fillRect(-5, 1, 9, 1);
  ctx.fillStyle = '#fff';
  ctx.fillRect(4, -1, 1, 1);
}
/**
 * Draws the fountains of the plaza parks: ripples in the basin, a central jet and eight arcing sprays.
 * @param {number} T0 Animation time in seconds. Uses: PARKS, CX, CY, VW, VH, ctx.
 */
let fountainList = null;
/**
 * @returns {{x:number,y:number}[]} World pixel centres of every fountain: the centre of each big plaza park and the basin in the
 * middle of each named plaza block (Plaza Vieja, Parque Central, Plaza de Armas, Plaza del Cristo). Built once.
 */
function fountainSpots() {
  if (fountainList) return fountainList;
  fountainList = PARKS.filter(pk => pk.kind === 'plaza').map(pk => ({x: (pk.xm + 1) * TS, y: (pk.ym + 1) * TS}));
  for (const key in SP)
    if (SP[key].k === 'plaza') {
      const [bx, by] = key.split(',').map(Number),
        o = blockO(bx, by);
      fountainList.push({x: o.x + 5 * TS, y: o.y + 5 * TS});
    }
  return fountainList;
}
function drawFountains(T0) {
  for (const c of fountainSpots()) {
    const cx = c.x - CX,
      cy = c.y - CY;
    if (cx < -30 || cx > VW + 30 || cy < -30 || cy > VH + 30) continue;
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const u = (T0 * 0.55 + i / 3) % 1;
      ctx.strokeStyle = 'rgba(255,255,255,' + 0.55 * (1 - u) + ')';
      ctx.beginPath();
      ctx.ellipse(0, 0, 3 + u * 9, 3 + u * 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // eight sprays: each drop flies out and up and falls back into the basin
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + 0.4;
      for (let j = 0; j < 5; j++) {
        const u = (T0 * 0.8 + j / 5 + k * 0.07) % 1,
          r = 2 + u * 9.5,
          z = 4 * 11 * u * (1 - u);
        ctx.fillStyle = u < 0.5 ? '#f4feff' : '#a8eef7';
        ctx.fillRect(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r - z), 1, 1);
      }
    }
    // the central jet
    for (let j = 0; j < 7; j++) {
      const z = 2 + j * 2.2 + Math.sin(T0 * 7 + j * 1.3) * 0.8;
      ctx.fillStyle = j > 4 ? '#a8eef7' : '#ffffff';
      ctx.fillRect(-1 + (j > 4 ? Math.round(Math.sin(T0 * 9 + j)) : 0), Math.round(-z), 2, 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let k = 0; k < 4; k++) {
      const u = (T0 * 1.3 + k / 4) % 1;
      ctx.fillRect(Math.round(Math.cos(k * 1.6 + T0) * u * 5), Math.round(-15 + u * 14 - 1), 1, 1);
    }
    ctx.restore();
  }
}
/**
 * Draws the fountains and every live water creature or ripple that is inside the view.
 * @param {number} T0 Animation time in seconds. Uses: wlife, CX, CY, VW, VH, ctx.
 */
function drawWater(T0) {
  drawFountains(T0);
  for (const e of wlife) {
    const sx = Math.round(e.x - CX),
      sy = Math.round(e.y - CY);
    if (sx < -40 || sx > VW + 40 || sy < -40 || sy > VH + 40) continue;
    if (e.t < 0) continue;
    if (e.k === 'rip') {
      const u = e.t / e.max;
      ctx.strokeStyle = 'rgba(255,255,255,' + 0.6 * (1 - u) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 1 + e.r * u, (1 + e.r * u) * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.k === 'drop') {
      ctx.fillStyle = 'rgba(235,250,255,' + (1 - e.t / e.max) + ')';
      ctx.fillRect(sx, sy - Math.round(e.z), 1, 1);
    } else if (e.k === 'fish') {
      const u = e.t / e.max,
        h = 4 * e.h * u * (1 - u),
        px = sx + Math.cos(e.a) * e.d * u,
        py = sy + Math.sin(e.a) * e.d * u,
        slope = (4 * e.h * (1 - 2 * u)) / e.max,
        ang = Math.atan2(Math.sin(e.a) * (e.d / e.max) - slope, Math.cos(e.a) * (e.d / e.max));
      ctx.fillStyle = 'rgba(10,30,50,.25)';
      ctx.fillRect(Math.round(px) - 1, Math.round(py), 3, 1);
      ctx.save();
      ctx.translate(Math.round(px), Math.round(py - h));
      ctx.rotate(ang);
      ctx.fillStyle = e.col;
      ctx.fillRect(-2, -1, 4, 2);
      ctx.fillRect(-4, -1, 2, 1);
      ctx.fillRect(-4, 1, 2, 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(1, -1, 1, 1);
      ctx.restore();
    } else if (e.k === 'fin') {
      const fade = Math.min(1, e.t / 0.8, (e.max - e.t) / 0.8);
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(sx - 3, sy, 7, 1);
      ctx.fillStyle = '#4d5a66';
      for (let r = 0; r < 6; r++)
        ctx.fillRect(
          sx - 1 + (r > 3 ? 0 : 0) - Math.round(Math.cos(e.a) * r * 0.4),
          sy - 6 + r,
          1 + Math.floor(r / 2),
          1
        );
      ctx.fillStyle = '#7b8a97';
      ctx.fillRect(sx, sy - 5, 1, 4);
      ctx.restore();
    } else if (e.k === 'jump') {
      if (e.jt < 0) {
        ctx.fillStyle = 'rgba(255,255,255,.25)';
        ctx.fillRect(sx - 2, sy, 5, 1);
        continue;
      }
      const u = e.jt,
        H = e.big ? 20 : 15,
        h = 4 * H * u * (1 - u),
        sp = e.v * 1.3,
        vy = Math.sin(e.a) * sp - (4 * H * (1 - 2 * u)) / (e.per * 0.7),
        ang = Math.atan2(vy, Math.cos(e.a) * sp),
        k = e.big ? 1.5 : 1;
      ctx.fillStyle = 'rgba(10,30,50,.3)';
      ctx.fillRect(sx - 4 * k, sy, 9 * k, 2);
      ctx.save();
      ctx.translate(sx, Math.round(sy - h));
      ctx.rotate(ang);
      ctx.scale(k, k);
      drawJumper(e.col, e.belly);
      ctx.restore();
    }
  }
}
