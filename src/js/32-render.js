/* ==================== render ==================== */
// Canvas rendering of the world each frame: cars, pedestrians, markers, effects, day/night lighting, siren lights
// and off-screen arrows. Uses the pre-drawn "world" canvas, S, me, cars, peds, fx, paradas, ctx, VW/VH (view size)
// and CX/CY (camera top-left in world pixels). render() is called once per frame from 36-main.js;
// ped() is also called from 17-accidents.js.
/**
 * Draws a car; the player car fades out while sinking in water (S.sink).
 * @param {Object} c A car entry (or me). Uses: S.sink, ctx.
 */
function drawCar(c) {
  if (c === me && S.sink) {
    const k = Math.min(1, S.sink.t / 3.2);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k * 0.92);
    drawCar0(c);
    ctx.restore();
    return;
  }
  drawCar0(c);
}
/**
 * Draws one car sprite and its shadow at its rotated screen position, plus passengers seen in the player car, ambulance light and police light bar.
 * @param {Object} c A car entry (or me) with spr, x, y, a. Uses: CX, CY, S.anim, me.pax.
 */
function drawCar0(c) {
  const fly = c === me && S.fly,
    s = fly ? deloSprite() : c.spr,
    sx = Math.round(c.x - CX),
    sy = Math.round(c.y - CY),
    lift = fly ? Math.round(9 + Math.sin(S.flyT * 3) * 1.5) : 0;
  ctx.save();
  ctx.translate(sx + 2, sy + 3);
  ctx.rotate(c.a);
  if (fly) ctx.globalAlpha = 0.7;
  ctx.drawImage(s.sh, -s.L / 2 - s.ox, -s.W / 2 - s.oy);
  ctx.restore();
  ctx.save();
  const ro = c === me ? rockOffset() : {x: 0, y: 0, a: 0};
  ctx.translate(sx + ro.x, sy - lift + ro.y);
  ctx.rotate(c.a + ro.a);
  if (fly) drawFlyFx(s, Math.hypot(c.vx, c.vy));
  ctx.drawImage(s.c, -s.L / 2 - s.ox, -s.W / 2 - s.oy);
  if (c === me && S.duck) drawDuck();
  if (c === me && me.pax.length) {
    const n = me.pax.length;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1,
        row = Math.floor(i / 2);
      const px = -2 + row * 4.2 - (row >= 3 ? 3 : 0);
      ctx.fillStyle = me.pax[i].col;
      ctx.fillRect(Math.round(px), side * (s.W / 2 - 0) + (side > 0 ? 0 : -2), 3, 2);
      ctx.fillStyle = '#e9b98f';
      ctx.fillRect(Math.round(px) + 1, side * (s.W / 2 + 1) + (side > 0 ? 0 : -1), 1, 1);
    }
  }
  if (c.amb) {
    const f = Math.floor(S.anim * 6) % 2,
      bx = Math.round(Math.round(s.L * 0.3) + Math.round(s.L * 0.32) - 2 - s.L / 2),
      h = Math.floor((s.W - 2) / 2),
      by = Math.round(1 - s.W / 2);
    ctx.fillStyle = f ? '#ff7078' : '#a82430';
    ctx.fillRect(bx, by, 1, h);
    ctx.fillStyle = f ? '#c8c8c8' : '#ffffff';
    ctx.fillRect(bx, by + h, 1, s.W - 2 - h);
  }
  if (c.cop && c.kind === 'cop') {
    /* flashing light bar: red and blue halves alternate while chasing */
    const on = c.state === 'chase',
      f = Math.floor(S.anim * 6) % 2,
      bx = Math.round(Math.round(s.L * 0.3) + 3 - s.L / 2),
      h = Math.floor((s.W - 2) / 2),
      by = Math.round(1 - s.W / 2);
    ctx.fillStyle = on && f ? '#ff7078' : '#a82430';
    ctx.fillRect(bx, by, 1, h);
    ctx.fillStyle = on && !f ? '#7fa6ff' : '#1f48b8';
    ctx.fillRect(bx, by + h, 1, s.W - 2 - h);
  }
  if (c.crash && Math.floor(S.anim * 3) % 2) {
    /* hazard lights of a car that has crashed: four amber corners */
    ctx.fillStyle = '#ffb000';
    const hx = Math.round(s.L / 2) - 2,
      hy = Math.round(s.W / 2) - 1;
    ctx.fillRect(-hx - 1, -hy - 1, 2, 2);
    ctx.fillRect(-hx - 1, hy - 1, 2, 2);
    ctx.fillRect(hx - 1, -hy - 1, 2, 2);
    ctx.fillRect(hx - 1, hy - 1, 2, 2);
  }
  if (c.float) drawFloatDecor(c);
  if (c.tow) {
    /* a tow truck's amber beacon on the cab */
    ctx.fillStyle = Math.floor(S.anim * 5) % 2 ? '#ffd23a' : '#b87800';
    ctx.fillRect(Math.round(s.L * 0.3) - Math.round(s.L / 2) + 2, -1, 2, 2);
  }
  if (c.plain && c.kind === 'cop' && c.state === 'chase') {
    /* an unmarked car's magnetic light on the roof, flashing red and blue while it chases */
    const f = Math.floor(S.anim * 7) % 2,
      bx = Math.round(Math.round(s.L * 0.3) + 4 - s.L / 2);
    ctx.fillStyle = f ? '#ff5560' : '#3a6bff';
    ctx.fillRect(bx, -1, 2, 2);
    ctx.fillStyle = f ? '#ffd0d4' : '#c0d0ff';
    ctx.fillRect(bx, -1, 1, 1);
  }
  ctx.restore();
  if (c.static && c.cat) drawCatOnWreck(c, sx, sy);
}
/**
 * Draws a pedestrian (standing, jumping, or lying down for the st states) at its screen position.
 * @param {Object} p A ped with x, y, col, jump and optional st ("down" blinks a red cross).
 */
function ped(p) {
  const sx = Math.round(p.x - CX),
    jo = p.jump > 0 ? -Math.round(Math.sin(((0.25 - p.jump) / 0.25) * Math.PI) * 2) : 0,
    sy = Math.round(p.y - CY) + jo,
    f = folk(p);
  if (p.st) {
    // lying on the ground: the same person, flat
    const s = f.s;
    ctx.fillStyle = 'rgba(20,10,30,.3)';
    ctx.fillRect(sx - Math.round(5 * s), sy + 1, Math.round(11 * s), 2);
    ctx.fillStyle = f.pants;
    ctx.fillRect(sx - Math.round(6 * s), sy - 1, Math.round(4 * s), Math.max(2, Math.round(3 * s)));
    ctx.fillStyle = p.col;
    ctx.fillRect(sx - Math.round(3 * s), sy - 2, Math.round(6 * s), Math.max(3, Math.round(4 * s)));
    ctx.fillStyle = f.skin;
    ctx.fillRect(sx + Math.round(3 * s), sy - 1, Math.round(3 * s), Math.max(2, Math.round(3 * s)));
    ctx.fillStyle = f.hair;
    ctx.fillRect(sx + Math.round(4 * s), sy - 1, Math.max(1, Math.round(2 * s)), 1);
    if (p.st === 'down' && Math.floor(S.anim * 2) % 2) {
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(sx - 1, sy - 8, 3, 1);
      ctx.fillRect(sx, sy - 9, 1, 3);
    }
    return;
  }
  drawFolk(sx, sy, f, p.col, Math.floor(S.anim * 6 + p.ph * 3) % 2, 0);
}
/**
 * Gives a pedestrian or waiting passenger a stable look, made from its random phase: a gender, an age (children are smaller,
 * adults vary a little) and skin, hair and trouser colours. Cached on the object as o.folk.
 * @param {{ph:number}} o A ped or passenger. @returns {{g:string,s:number,skin:string,hair:string,pants:string,hat:number}}
 */
function folk(o) {
  if (o.folk) return o.folk;
  const r = mulberry(Math.floor(o.ph * 100000) + 11),
    kid = r() < 0.2,
    g = r() < 0.5 ? 'f' : 'm';
  return (o.folk = {
    g,
    s: kid ? 0.6 + r() * 0.15 : 0.9 + r() * 0.17,
    skin: SKINS[Math.floor(r() * SKINS.length)],
    hair: HAIRS[Math.floor(r() * HAIRS.length)],
    pants: ['#2a2a3a', '#3a4a6a', '#5a4a3a', '#6a6a72', '#2f4a3a'][Math.floor(r() * 5)],
    hat: !kid && g === 'm' && r() < 0.18 ? 1 : 0
  });
}
/**
 * Draws one standing person in the same style and proportions as the player (about 8 px wide and 15 px tall for an adult), scaled
 * by f.s so children are smaller. Women have long hair and a skirt hem, men short hair, some with a cap.
 * @param {number} sx Screen x of the feet. @param {number} sy Screen y of the feet. @param {Object} f Look from folk().
 * @param {string} shirt Shirt colour. @param {number} st Walking step 0 or 1. @param {number} wave 1 to raise an arm (waiting passenger).
 */
function drawFolk(sx, sy, f, shirt, st, wave) {
  const s = f.s,
    R = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(
        sx + Math.round(x * s),
        sy + Math.round(y * s),
        Math.max(1, Math.round(w * s)),
        Math.max(1, Math.round(h * s))
      );
    };
  R(-3, 3, 7, 2, 'rgba(20,10,30,.35)');
  R(-2 + st, 3, 2, 3, f.pants);
  R(1 - st, 3, 2, 3, f.pants);
  R(-3, -4, 6, 7, shirt);
  R(-4, -3 + st, 1, 4, f.skin);
  if (wave) R(3, -8, 1, 5, f.skin);
  else R(3, -3 - st, 1, 4, f.skin);
  R(-2, -8, 4, 4, f.skin);
  if (f.g === 'f') {
    R(-3, -9, 6, 2, f.hair);
    R(-3, -8, 1, 5, f.hair);
    R(2, -8, 1, 5, f.hair);
    R(-3, -1, 6, 1, '#c8223a');
  } else if (f.hat) {
    R(-3, -10, 6, 2, '#2a5a8a');
    R(-3, -8, 6, 1, '#1d3d5c');
  } else R(-2, -9, 4, 2, f.hair);
}
/* Camera margins: the camera may scroll past the world edge by as much as the HUD panels take up,
   so the car is never hidden behind a panel when driving along the top, bottom or right edge. */
/**
 * MG is the current camera margin, MGT the target, in canvas pixels (l, r, t, b).
 */
const arrcv = $('arrcv'),
  actx = arrcv.getContext('2d');
const MG = {l: 0, r: 0, t: 0, b: 0},
  MGT = {l: 0, r: 0, t: 0, b: 0};
// Frames until the HUD margins are measured again.
let mgTick = 0;
/**
 * Measures how much of the canvas the HUD panels cover, so the camera can scroll past the world edge by that amount.
 * Panel boxes are converted from page pixels to the stage (SW x SH) and then to canvas pixels.
 * @returns {{l: number, r: number, t: number, b: number}} Margins in canvas pixels; zero on the title screen or when the HUD is hidden.
 */
function hudMargins() {
  const o = {l: 0, r: 0, t: 0, b: 0};
  if (S.mode === 'title' || $('hud').classList.contains('hidden')) return o;
  const st = $('stage'),
    sr = st.getBoundingClientRect(),
    k = sr.width / SW;
  if (!k) return o;
  const box = id => {
    const e = $(id);
    if (!e || e.classList.contains('hidden')) return null;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {l: (r.left - sr.left) / k, r: (r.right - sr.left) / k, t: (r.top - sr.top) / k, b: (r.bottom - sr.top) / k};
  };
  const PAD = 18,
    mi = box('mini'),
    dash = box('dash'),
    wa = box('watch'),
    mp = box('mpanel');
  let t = 0,
    b = 0,
    r = PAD;
  [wa, mi].forEach(x => {
    if (x) t = Math.max(t, x.b + PAD);
  });
  [dash].forEach(x => {
    if (x) b = Math.max(b, SH - x.t + PAD);
  });
  if (mp) r = Math.max(r, SW - mp.l + PAD);
  const fx = VW / SW,
    fy = VH / SH;
  o.l = Math.round(PAD * fx);
  o.r = Math.round(r * fx);
  o.t = Math.round(t * fy);
  o.b = Math.round(b * fy);
  return o;
}
/**
 * Re-measures the margins every 12 frames and eases MG toward them (18% per frame) so the camera does not jump when panels open.
 * Changes: MG, MGT, mgTick.
 */
function updateMargins() {
  if (mgTick-- <= 0) {
    mgTick = 12;
    Object.assign(MGT, hudMargins());
  }
  for (const k in MG) {
    const d = MGT[k] - MG[k];
    MG[k] = Math.abs(d) < 0.5 ? MGT[k] : MG[k] + d * 0.18;
  }
}
// Offscreen light map canvas (lmc, lmg is its context), used for the night lighting pass in render().
const lmc = document.createElement('canvas'),
  lmg = lmc.getContext('2d');
// Caches for the headlight cone and the siren beam sprites (built on first use).
let coneImg = null,
  beamImg = null;
/**
 * Builds and caches the blurred siren sprites: a wedge beam (red, blue, white) and a small round core glow for each color.
 * @returns {Object} {r, cr, red, blue, white, cRed, cBlue, cWhite}: canvases plus beam radius r and core radius cr, in pixels.
 */
function beamSprites() {
  if (beamImg) return beamImg;
  const r = 46,
    cr = 14,
    mk = (rgb, wedge) => {
      const c = document.createElement('canvas'),
        n = wedge ? r * 2 : cr * 2;
      c.width = c.height = n;
      const g = c.getContext('2d');
      try {
        g.filter = wedge ? 'blur(3px)' : 'blur(2px)';
      } catch (e) {}
      const h = n / 2,
        gr = g.createRadialGradient(h, h, 1, h, h, h - 3);
      if (wedge) {
        gr.addColorStop(0, 'rgba(' + rgb + ',.85)');
        gr.addColorStop(0.5, 'rgba(' + rgb + ',.35)');
        gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(h, h);
        g.arc(h, h, h - 4, -0.42, 0.42);
        g.closePath();
        g.fill();
      } else {
        gr.addColorStop(0, 'rgba(' + rgb + ',.9)');
        gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(h, h, h - 3, 0, 7);
        g.fill();
      }
      return c;
    };
  return (beamImg = {
    r,
    cr,
    red: mk('255,45,55', 1),
    blue: mk('70,120,255', 1),
    white: mk('255,255,255', 1),
    cRed: mk('255,70,70', 0),
    cBlue: mk('90,140,255', 0),
    cWhite: mk('255,255,255', 0)
  });
}
/**
 * Builds and caches one headlight cone sprite (124x70 px, blurred, warm white) used in the light map.
 * @returns {HTMLCanvasElement}
 */
function headCone() {
  if (coneImg) return coneImg;
  const c = document.createElement('canvas');
  c.width = 124;
  c.height = 70;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(6, 35, 2, 6, 35, 112);
  gr.addColorStop(0, 'rgba(255,244,205,.95)');
  gr.addColorStop(0.3, 'rgba(255,236,180,.55)');
  gr.addColorStop(1, 'rgba(255,230,170,0)');
  try {
    g.filter = 'blur(4px)';
  } catch (e) {}
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(6, 31);
  g.lineTo(112, 6);
  g.lineTo(112, 64);
  g.lineTo(6, 39);
  g.closePath();
  g.fill();
  return (coneImg = c);
}
/**
 * Draws a whole frame: world background, sea shimmer, markers, pedestrians, cars, effects, palm canopies, day/night lighting, siren beams, floating text, off-screen arrows and a red warning tint.
 * Sets the camera (CX, CY) from S.cam with shake and the HUD margins.
 * Uses/changes: CX, CY, ctx, S, me, cars, peds, fx, cps, paradas, palms, signs.
 */
function render() {
  updateMargins();
  const sh = S.shake,
    ml = Math.round(MG.l),
    mr = Math.round(MG.r),
    mt = Math.round(MG.t),
    mb = Math.round(MG.b);
  // Camera top-left: the camera center minus half the view, plus a small random shake, clamped so it may go past the world edge only by the HUD margins.
  CX = clamp(Math.round(S.cam.x - VW / 2 + (Math.random() - 0.5) * sh * 1.2), -ml, WPX - VW + mr);
  CY = clamp(Math.round(S.cam.y - VH / 2 + (Math.random() - 0.5) * sh * 1.2), -mt, HPX - VH + mb);
  const T0 = S.anim;
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  // Camera is outside the world: fill with dark color and copy only the part of the world that exists; the bottom row is stretched to continue the open sea south.
  if (CX < 0 || CY < 0 || CX + VW > WPX || CY + VH > HPX) {
    ctx.fillStyle = '#1a0f1c';
    ctx.fillRect(0, 0, VW, VH);
    const x0 = Math.max(CX, 0),
      x1 = Math.min(CX + VW, WPX),
      y0 = Math.max(CY, 0),
      y1 = Math.min(CY + VH, HPX);
    if (x1 > x0 && y1 > y0) {
      ctx.drawImage(world, x0, y0, x1 - x0, y1 - y0, x0 - CX, y0 - CY, x1 - x0, y1 - y0);
      if (CY + VH > HPX) ctx.drawImage(world, x0, HPX - 1, x1 - x0, 1, x0 - CX, HPX - CY, x1 - x0, CY + VH - HPX);
    } /* open sea continues south */
  } else ctx.drawImage(world, CX, CY, VW, VH, 0, 0, VW, VH);
  // Sea shimmer: rows of small white dashes whose horizontal offset and alpha follow a sine of time and position, plus sparkles along the shoreline.
  // sea shimmer
  const seaY = (MCH + 1) * TS - CY;
  if (seaY < VH) {
    for (let y = Math.max(0, seaY + 3); y < VH; y += 7)
      // anchored to the world (not the screen), so the dashes scroll with the sea when driving fast
      for (let x = -((y * 3) % 17) - (((CX % 17) + 17) % 17); x < VW; x += 17) {
        const o = Math.sin(T0 * 1.4 + (x + CX) * 0.05 + y * 0.4);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.12 + 0.1 * o) + ')';
        ctx.fillRect(x + Math.round(o * 3), y, 5, 1);
      }
    // shoreline sparkles: few, slow, and fixed to world columns (every 12 px) so they do not flicker as the view scrolls
    for (let wx = Math.floor(CX / 12) * 12; wx < CX + VW; wx += 12) {
      const o = Math.sin(T0 * 1.1 + wx * 0.37);
      if (o > 0.9) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.45 * (o - 0.9) * 10).toFixed(2) + ')';
        ctx.fillRect(wx - CX, seaY - 1 - Math.round((o - 0.9) * 10), 2, 2);
      }
    }
  }
  drawWater(T0);
  drawSecret();
  drawRockFx();
  // ground markers
  paradas.forEach(p => {
    const sx = Math.round(p.x - CX),
      sy = Math.round(p.y - CY);
    if (sx < -20 || sx > VW + 20 || sy < -20 || sy > VH + 20) return;
    ctx.fillStyle = '#444';
    ctx.fillRect(sx + 4, sy - 8, 1, 9);
    ctx.fillStyle = p.q.length ? (p.q.some(q => q.trait === 'free') ? '#b6ff3d' : '#ffd166') : '#cfcfc4';
    ctx.fillRect(sx + 2, sy - 12, 5, 4);
    ctx.fillStyle = '#2a1b2d';
    ctx.fillRect(sx + 4, sy - 11, 1, 2);
  });
  const dests = new Set(me.pax.map(p => p.dest));
  dests.forEach(d => {
    const sx = d.x - CX,
      sy = d.y - CY;
    if (sx < -30 || sx > VW + 30 || sy < -40 || sy > VH + 30) return;
    const r = 11 + Math.sin(T0 * 5) * 2;
    ctx.strokeStyle = '#33e0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(Math.round(sx), Math.round(sy), r, 0, 7);
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(51,224,255,.35)';
    ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 34, 3, 34);
    ctx.globalCompositeOperation = 'source-over';
    if (Math.hypot(me.x - d.x, me.y - d.y) < 130) {
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(d.name, Math.round(sx) + 1, Math.round(sy) - 37);
      ctx.fillStyle = '#bff6ff';
      ctx.fillText(d.name, Math.round(sx), Math.round(sy) - 38);
    }
  });
  drawChop();
  // garage / gas pulse
  [[GARAGE_Z.x, GARAGE_Z.y, '#ffd166']]
    .concat(GAS_Z.map(z => [z.x, z.y, S.shortage > 0 ? '#ff4d6d' : '#ff7aa2']))
    .forEach(([x, y, c]) => {
      const sx = x - CX,
        sy = y - CY;
      if (sx < -30 || sx > VW + 30 || sy < -30 || sy > VH + 30) return;
      ctx.strokeStyle = c;
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(T0 * 4);
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(sx) - 16, Math.round(sy) - 12, 32, 24);
      ctx.globalAlpha = 1;
    });
  // checkpoints
  cps.forEach(c => {
    const sx = Math.round(c.x - CX),
      sy = Math.round(c.y - CY);
    if (sx < -90 || sx > VW + 90 || sy < -90 || sy > VH + 90) return;
    ctx.fillStyle = 'rgba(255,60,60,' + (0.14 + 0.06 * Math.sin(T0 * 6)) + ')';
    ctx.beginPath();
    ctx.arc(sx, sy, c.r, 0, 7);
    ctx.fill();
    for (let k = -2; k <= 2; k++) {
      const cx = sx + k * 10,
        cy = sy - 18;
      ctx.fillStyle = '#ff7a3d';
      ctx.fillRect(cx - 2, cy, 4, 5);
      ctx.fillStyle = '#fff';
      ctx.fillRect(cx - 2, cy + 2, 4, 1);
    }
    [
      [-28, -26],
      [26, -26]
    ].forEach(([ox, oy]) => {
      const px = sx + ox,
        py = sy + oy;
      ctx.fillStyle = 'rgba(20,10,30,.3)';
      ctx.fillRect(px - 1, py + 1, 4, 2);
      ctx.fillStyle = '#c9b27a';
      ctx.fillRect(px - 1, py - 3, 3, 4);
      ctx.fillStyle = '#e0b48c';
      ctx.fillRect(px - 1, py - 5, 3, 2);
      ctx.fillStyle = '#2f4a2f';
      ctx.fillRect(px - 2, py - 6, 5, 2);
    });
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText('CONTROL', sx + 1, sy - 30);
    ctx.fillStyle = '#ff6a6a';
    ctx.fillText('CONTROL', sx, sy - 31);
  });
  S.wps.forEach(w => {
    const sx = Math.round(w.x - CX),
      sy = Math.round(w.y - CY);
    if (sx < -20 || sx > VW + 20 || sy < -40 || sy > VH + 20) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,79,216,.4)';
    ctx.fillRect(sx - 1, sy - 40, 3, 40);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(sx - 4, sy - 46, 9, 9);
    ctx.fillStyle = '#ff4fd8';
    ctx.fillRect(sx - 3, sy - 45, 7, 7);
    ctx.fillStyle = '#fff';
    ctx.fillRect(sx - 1, sy - 43, 3, 3);
  });
  // pax & peds
  peds.forEach(p => {
    const sx = p.x - CX,
      sy = p.y - CY;
    if (sx > -10 && sx < VW + 10 && sy > -10 && sy < VH + 10) ped(p);
  });
  drawVenues();
  drawProps();
  drawMission2();
  drawLamps();
  drawMamas();
  drawNPCs();
  drawZoo();
  drawPigeons();
  drawAnimals();
  paradas.forEach(p =>
    p.q.forEach(q => {
      const sx = Math.round(q.x - CX),
        sy = Math.round(q.y - CY);
      if (sx < -10 || sx > VW + 10 || sy < -14 || sy > VH + 10) return;
      const w = Math.sin(S.anim * 8 + q.ph) > 0,
        fo = folk(q);
      drawFolk(sx, sy, fo, q.col, 0, w ? 1 : 0);
      // the markers and bars sit above the taller figure
      ctx.save();
      ctx.translate(0, -Math.round(5 * fo.s));
      if (q.tour) {
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(sx - 1, sy - 19, 3, 1);
      }
      if (q.trait === 'talker') {
        // speech bubble beside the head
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx + 2, sy - 8, 5, 3);
        ctx.fillRect(sx + 2, sy - 5, 1, 1);
      } else if (q.trait === 'drunk') {
        // green bottle in hand, wobbling
        ctx.fillStyle = '#3a8f4a';
        ctx.fillRect(sx + 3 + Math.round(Math.sin(S.anim * 3 + q.ph)), sy - 8, 2, 4);
      } else if (q.trait === 'free') {
        // bright outfit, long hair (or a cap on a man) and a hand on the hip
        ctx.fillStyle = '#b6ff3d';
        ctx.fillRect(sx - 2, sy - 3, 5, 4);
        // the freelancer is of the opposite sex to the player: a woman when the player is a man, a man when the player is a woman
        ctx.fillStyle = FEM() ? '#fff' : '#2a1b2d';
        if (FEM()) ctx.fillRect(sx - 2, sy - 7, 5, 2);
        else {
          ctx.fillRect(sx - 2, sy - 6, 5, 1);
          ctx.fillRect(sx - 2, sy - 6, 1, 4);
        }
      } else if (q.trait === 'informer') {
        // dark hat and sunglasses
        ctx.fillStyle = '#1b1b24';
        ctx.fillRect(sx - 2, sy - 7, 5, 1);
        ctx.fillRect(sx - 1, sy - 5, 3, 1);
      }
      if (q.state === 'wait') {
        ctx.fillStyle = q.trait === 'free' ? '#b6ff3d' : '#ffd166';
        ctx.fillRect(sx, sy - 12 - Math.round(Math.sin(S.anim * 5 + q.ph)), 1, 3);
        ctx.fillRect(sx, sy - 8 - Math.round(Math.sin(S.anim * 5 + q.ph)), 1, 1);
      }
      ctx.fillStyle = '#000';
      ctx.fillRect(sx - 4, sy - 16, 9, 2);
      ctx.fillStyle = q.pat / q.mx > 0.4 ? '#7bd88f' : '#ff6a6a';
      ctx.fillRect(sx - 4, sy - 16, Math.round(9 * clamp(q.pat / q.mx, 0, 1)), 2);
      ctx.restore();
    })
  );
  // cars
  drawStains();
  for (const c of cars) {
    if (c.x > CX - 50 && c.x < CX + VW + 50 && c.y > CY - 50 && c.y < CY + VH + 50) drawCar(c);
  }
  drawCrews();
  drawFoot();
  drawSink();
  // a flying DeLorean is drawn after the palm canopies below, so it passes over the treetops
  if (!S.fly) drawCar(me);
  drawMpts();
  // siren lights
  for (const c of cars) {
    if (
      c.kind === 'cop' &&
      c.state === 'chase' &&
      c.x > CX - 30 &&
      c.x < CX + VW + 30 &&
      c.y > CY - 30 &&
      c.y < CY + VH + 30
    ) {
      const f = Math.floor(S.anim * 6) % 2,
        sx = Math.round(c.x - CX),
        sy = Math.round(c.y - CY);
      ctx.fillStyle = f ? '#ff2a2a' : '#2a6aff';
      ctx.fillRect(sx - 1, sy - 4, 2, 3);
      ctx.fillStyle = f ? '#2a6aff' : '#ff2a2a';
      ctx.fillRect(sx - 1, sy + 1, 2, 3);
    }
  }
  // fx smoke/sparks
  for (const f of fx) {
    const sx = Math.round(f.x - CX),
      sy = Math.round(f.y - CY);
    if (f.k === 'smoke') {
      const t = f.life / f.max,
        r = Math.round(f.r * (1 + t * 1.4));
      ctx.fillStyle = f.d ? 'rgba(25,22,26,' + 0.55 * (1 - t) + ')' : 'rgba(190,190,190,' + 0.5 * (1 - t) + ')';
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    } else if (f.k === 'spark') {
      ctx.fillStyle = Math.random() < 0.5 ? '#ffd166' : '#fff';
      ctx.fillRect(sx, sy, 1, 1);
    }
  }
  // palm canopies
  if (palmSpr)
    for (const p of palms) {
      const sx = Math.round(p.x - CX),
        sy = Math.round(p.y - CY);
      if (sx < -30 || sx > VW + 30 || sy < -30 || sy > VH + 30) continue;
      const sw = Math.round(Math.sin(S.anim * 1.3 + p.x) * 1);
      ctx.drawImage(palmSh, sx - 22 + 9, sy - 26 + 6);
      ctx.drawImage(palmSpr, sx - 22 + sw, sy - 26);
    }
  drawHeli();
  if (S.fly) drawCar(me);
  // Lighting. Night strength n above 0.15 uses a light map: fill it with the darkness color, add headlight cones with "lighter", then multiply it over the frame so lamps reveal the scene. Lighter n just multiplies a flat color. Blackout forces full night.
  // day/night
  const h = hourNow();
  let L = lightAt(h);
  if (S.blackout) L = {c: [34, 40, 84], n: 1};
  else if (S.apagonT > 0 && L.n > 0.3) L = {c: [24, 30, 66], n: 1}; // an apagón is darker than an ordinary night
  if (h > 10 && h < 15) {
    ctx.fillStyle = 'rgba(255,244,214,.10)';
    ctx.fillRect(0, 0, VW, VH);
  }
  const dark = 'rgb(' + L.c.map(Math.round) + ')';
  if (L.n > 0.15) {
    /* light map: the darkness colour with soft headlight cones added on top, multiplied over the scene,
       so headlights really reveal the road and buildings instead of only tinting them */
    if (lmc.width !== VW || lmc.height !== VH) {
      lmc.width = VW;
      lmc.height = VH;
    }
    lmg.globalCompositeOperation = 'source-over';
    lmg.globalAlpha = 1;
    lmg.fillStyle = dark;
    lmg.fillRect(0, 0, VW, VH);
    lmg.globalCompositeOperation = 'lighter';
    lmg.globalAlpha = clamp(L.n, 0, 1) * 0.9;
    const cone = headCone(),
      cut = c => {
        // a flying DeLorean floats above the road: its headlights rise with it (same lift as in drawCar0)
        // the player's car also shakes while it rocks (see rockOffset), and its lights go with it
        const ro = c === me ? rockOffset() : {x: 0, y: 0, a: 0},
          sx = c.x - CX + ro.x,
          sy = c.y - CY + ro.y - (c === me && S.fly ? Math.round(9 + Math.sin(S.flyT * 3) * 1.5) : 0);
        if (sx < -130 || sx > VW + 130 || sy < -130 || sy > VH + 130) return;
        lmg.save();
        lmg.translate(Math.round(sx), Math.round(sy));
        lmg.rotate(c.a + ro.a);
        // a horse carriage has one small lantern, not two headlights: a narrower, dimmer cone
        const cart = (c === me ? me.stolen && me.stolen.t : c.t) === 'cart';
        if (cart) lmg.globalAlpha *= 0.55;
        lmg.drawImage(cone, c.L / 2 - 6, cart ? -26 : -35, 124, cart ? 52 : 70);
        lmg.restore();
      };
    cars.forEach(c => {
      if (!c.static) cut(c);
    });
    if (!me.stall) cut(me);
    cityLightMap(lmg, clamp(L.n, 0, 1));
    heliLightMap(lmg, clamp(L.n, 0, 1));
    missionLightMap(lmg, clamp(L.n, 0, 1));
    lmg.globalAlpha = 1;
    lmg.globalCompositeOperation = 'source-over';
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(lmc, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    drawCityGlow(clamp(L.n, 0, 1));
  } else {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, VW, VH);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (L.n > 0.15) {
    ctx.globalCompositeOperation = 'lighter';
    const a = clamp(L.n, 0, 1);
    for (const s of signs) {
      if (blackoutOn()) break;
      const sx = s.x - CX,
        sy = s.y - CY;
      if (sx < -40 || sx > VW + 20 || sy < -20 || sy > VH + 20) continue;
      const fl = s.big ? 1 : 0.8 + 0.2 * Math.sin(T0 * 9 + s.x);
      ctx.fillStyle = s.c;
      ctx.globalAlpha = a * 0.28 * fl;
      ctx.fillRect(Math.round(sx) - 4, Math.round(sy) - 4, s.w + 8, s.h + 10);
      ctx.globalAlpha = a * (s.big ? 0.35 : 0.95) * fl;
      ctx.fillRect(Math.round(sx) + 1, Math.round(sy) + 1, s.w - 2, s.h - 2);
    }
    ctx.fillStyle = '#fff0a8';
    const hl = c => {
      const ro = c === me ? rockOffset() : {x: 0, y: 0, a: 0},
        sx = c.x - CX + ro.x,
        sy = c.y - CY + ro.y - (c === me && S.fly ? Math.round(9 + Math.sin(S.flyT * 3) * 1.5) : 0);
      if (sx < -60 || sx > VW + 60 || sy < -60 || sy > VH + 60) return;
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy));
      ctx.rotate(c.a + ro.a);
      const lx = c.L / 2 - 1,
        ly = c.W / 2 - 2.5;
      ctx.globalAlpha = a * 0.3;
      const cart = (c === me ? me.stolen && me.stolen.t : c.t) === 'cart';
      ctx.beginPath();
      if (cart) ctx.arc(lx + 1, 0, 4, 0, 7); /* one lantern in the middle */
      else {
        ctx.arc(lx + 1, -ly, 4, 0, 7);
        ctx.arc(lx + 1, ly, 4, 0, 7);
      }
      ctx.fill(); /* soft glow round each lamp */
      ctx.globalAlpha = a * 0.95;
      if (cart) ctx.fillRect(lx, -1, 2, 2);
      else {
        ctx.fillRect(lx, -ly - 1, 2, 2);
        ctx.fillRect(lx, ly - 1, 2, 2);
      }
      ctx.restore();
    };
    cars.forEach(c => {
      if (!c.static) hl(c);
    });
    if (!me.stall) hl(me);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  // the DeLorean's fire trails are drawn after the night lighting, so they glow in the dark
  drawFireTrails();
  // Siren beacon: two blurry beams rotate around chasing cops and ambulances, 180 degrees apart, with a core glow whose color follows the beam sign of sin(ang).
  // siren beacon: two blurry beams spin round the light bar, red and blue
  for (const c of cars) {
    if ((c.kind === 'cop' && c.state === 'chase') || c.kind === 'amb') {
      const sx = c.x - CX,
        sy = c.y - CY;
      if (sx < -70 || sx > VW + 70 || sy < -70 || sy > VH + 70) continue;
      const bm = beamSprites(),
        ang = S.anim * (CALM ? 3 : 9) + c.seed,
        amb = c.kind === 'amb';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(Math.round(sx), Math.round(sy));
      ctx.rotate(ang);
      ctx.globalAlpha = 0.9;
      ctx.drawImage(bm.red, -bm.r, -bm.r);
      ctx.rotate(Math.PI);
      ctx.drawImage(amb ? bm.white : bm.blue, -bm.r, -bm.r);
      ctx.rotate(-ang - Math.PI);
      const ph = Math.sin(ang);
      ctx.globalAlpha = CALM ? 0.6 : 0.55 + 0.25 * Math.abs(ph);
      ctx.drawImage(ph > 0 ? bm.cRed : amb ? bm.cWhite : bm.cBlue, -bm.cr, -bm.cr); /* soft core glow */
      ctx.restore();
    }
  }
  // floating text
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  for (const f of fx) {
    if (f.k !== 'text') continue;
    const sx = Math.round(f.x - CX),
      sy = Math.round(f.y - CY);
    ctx.globalAlpha = clamp(2 - (f.life / f.max) * 2, 0, 1);
    ctx.fillStyle = '#000';
    ctx.fillText(f.txt, sx + 1, sy + 1);
    ctx.fillStyle = f.col;
    ctx.fillText(f.txt, sx, sy);
  }
  ctx.globalAlpha = 1;
  // offscreen arrows
  const arrows = [];
  dests.forEach(d => arrows.push([d.x, d.y, '#33e0ff']));
  S.wps.forEach(w => arrows.push([w.x, w.y, '#ff4fd8']));
  if (S.foot) arrows.push([me.x, me.y, '#7bd88f']);
  S.mpts.forEach(p => {
    if (!p.hidden) arrows.push([p.x, p.y, '#b388ff']);
  });
  // El Robo del Wi-Fi: an arrow to the hotspot that is working right now.
  if (S.mission && S.mission.id === 'wifi' && S.mission.d.spots) {
    const w = S.mission.d.spots[S.mission.d.live];
    arrows.push([w.x, w.y, '#33ffb0']);
  }
  // The lost chicken: a pulsing search ring around the area she is in, and an arrow to it from afar.
  if (S.mission && S.mission.id === 'chicken' && S.mission.d.chicken && !S.mission.d.caught) {
    const c = S.mission.d.chicken,
      rx = Math.round(c.hx - CX),
      ry = Math.round(c.hy - CY);
    arrows.push([c.hx, c.hy, '#ffe9a8']);
    if (rx > -150 && rx < VW + 150 && ry > -150 && ry < VH + 150) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,214,102,' + (0.55 + 0.25 * Math.sin(T0 * 4)) + ')';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(rx, ry, 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (me.pax.length < capacity() && !me.stall) {
    let b = null,
      bd = 1e9;
    paradas.forEach(p =>
      p.q.forEach(q => {
        const d = Math.hypot(q.x - me.x, q.y - me.y);
        if (d < bd) {
          bd = d;
          b = q;
        }
      })
    );
    if (b) arrows.push([b.x, b.y, b.trait === 'free' ? '#b6ff3d' : '#ffd166']);
  }
  // An arrow to the nearest waiting freelancer, wherever it is.
  {
    let b = null,
      bd = 1e9;
    paradas.forEach(p =>
      p.q.forEach(q => {
        const d = q.trait === 'free' ? Math.hypot(q.x - me.x, q.y - me.y) : 1e9;
        if (d < bd) {
          bd = d;
          b = q;
        }
      })
    );
    if (b) arrows.push([b.x, b.y, '#b6ff3d']);
  }
  // The pointers are HUD elements: they are drawn on their own canvas above the world (stage pixels), kept inside the free
  // part of the screen, and never behind the dash.
  {
    const hide = $('hud').classList.contains('hidden');
    arrcv.style.display = hide ? 'none' : 'block';
    actx.clearRect(0, 0, SW, SH);
    const fk = SW / VW,
      hb = MG.b ? MG.b * fk - 18 : 0,
      top = 14,
      bot = SH - hb - 14,
      left = 14,
      right = SW - 14;
    if (!hide)
      for (const [x, y, c] of arrows) {
        const sx = x - CX,
          sy = y - CY;
        if (sx > 8 && sx < VW - 8 && sy > 8 && sy < VH - 8) continue;
        const a = Math.atan2(sy - VH / 2, sx - VW / 2),
          co = Math.cos(a),
          si = Math.sin(a),
          kx = Math.abs(co) > 1e-4 ? (SW / 2 - left) / Math.abs(co) : 1e9,
          ky = Math.abs(si) > 1e-4 ? (si > 0 ? bot - SH / 2 : SH / 2 - top) / Math.abs(si) : 1e9,
          k = Math.min(kx, ky);
        actx.save();
        actx.translate(Math.round(SW / 2 + co * k), Math.round(SH / 2 + si * k));
        actx.rotate(a);
        actx.scale(1.7, 1.7);
        actx.fillStyle = '#000';
        actx.beginPath();
        actx.moveTo(7, 0);
        actx.lineTo(-4, -5);
        actx.lineTo(-4, 5);
        actx.fill();
        actx.fillStyle = c;
        actx.beginPath();
        actx.moveTo(5, 0);
        actx.lineTo(-3, -3.5);
        actx.lineTo(-3, 3.5);
        actx.fill();
        actx.restore();
      }
  }
  // Pulsing red screen tint while engine damage (me.brk) is above 85 and the car is not stalled.
  // jump-start / pulled-over tint
  if (me.brk > 85 && !me.stall) {
    ctx.fillStyle = 'rgba(255,40,40,' + (0.04 + 0.04 * Math.sin(S.anim * 10)) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
  drawTimeFlash();
}
