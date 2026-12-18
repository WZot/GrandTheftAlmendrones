/* ==================== city lights and the apagón ==================== */
/*
 * At night the city has street lamps (pools of warm light on the sidewalks), lit windows on the facades, and generators at the
 * garage, the chop shop, the gas stations and the palace. An apagón is a power cut at night (the grid in the early 1990s failed
 * often): the lamps, the windows and the neon signs go out, only some windows show a candle, the generators keep running, traffic
 * crawls, people are desperate for a ride and fares pay more, the police see less far, and crashes are more likely.
 * Depends on: SPOTS, tiles, T, TS, MCH, MW, GARAGE_Z, CHOP_Z, GAS_Z, PARKS, S, hourNow, lightAt. Used by 32-render.js (drawing), 31-update.js
 * (apagonStep), 14-ai-cars.js, 16-passengers.js and 17-accidents.js (the effects).
 */
// Lamps, windows, generator spots and park bonfires, built on first use: {lamps: [{x, y}], wins: [{x, y, r}], gens: [{x, y, r}], fires: [{x, y}]}.
// Park lamps stand on the paths, cobbles and bridges of every park; about 6 parks in 10 have a place where people light a bonfire in a blackout.
let CL = null,
  CLS = null;
/**
 * Builds (once) the places that give light at night.
 * @returns {{lamps:Object[], wins:Object[], gens:Object[]}} wins have r in 0..1: the share of people who still have a candle.
 */
function cityLights() {
  if (CL) return CL;
  const lamps = [],
    wins = [],
    gens = [GARAGE_Z, CHOP_Z, ...GAS_Z].map(z => ({x: z.x, y: z.y, r: z.r * 2.2}));
  for (const s of SPOTS) if ((s.tx * 7 + s.ty * 3) % 6 === 0) lamps.push({x: s.x + s.d[0] * 5, y: s.y + s.d[1] * 5});
  for (let ty = 1; ty < MCH; ty++)
    for (let tx = 1; tx < MW - 1; tx++) {
      if (tiles[idx(tx, ty)] !== T.BLDG || tileAt(tx, ty + 1) === T.BLDG) continue;
      const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      for (let k = 0; k < 2; k++)
        if (((h >>> (k * 5)) & 31) / 31 < 0.62)
          wins.push({x: tx * TS + 3 + k * 7, y: ty * TS + 11, r: ((h >>> (k * 3 + 7)) & 15) / 15});
    }
  const fires = [],
    walk = t => t === T.GRASS || t === T.PLAZA || t === T.COBBLE;
  PARKS.forEach((pk, i) => {
    // Park lamps stand only on the paved paths, the cobbles and the bridges (never on grass or on the sports court), about 6 tiles apart.
    const crt = pk.court,
      mine = [];
    for (let ty = pk.y0 + 1; ty < pk.y1; ty++)
      for (let tx = pk.x0 + 1; tx < pk.x1; tx++) {
        const t = tileAt(tx, ty);
        if (
          (t !== T.PLAZA && t !== T.COBBLE) ||
          (crt && tx >= crt[0] && tx < crt[0] + crt[2] && ty >= crt[1] && ty < crt[1] + crt[3])
        )
          continue;
        if (mine.some(m => (m.tx - tx) * (m.tx - tx) + (m.ty - ty) * (m.ty - ty) < 42)) continue;
        mine.push({tx, ty});
        lamps.push({x: (tx + 0.5) * TS, y: (ty + 0.5) * TS});
      }
    if ((i * 37 + 11) % 10 >= 6 || pk.kind === 'palace') return;
    for (let r = 0; r < 6; r++) {
      const c = [];
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) c.push([dx, dy]);
      const hit = c.find(([dx, dy]) => walk(tileAt(Math.round(pk.xm) + dx, Math.round(pk.ym) + dy)));
      if (hit) {
        fires.push({x: (Math.round(pk.xm) + hit[0] + 0.5) * TS, y: (Math.round(pk.ym) + hit[1] + 0.5) * TS});
        break;
      }
    }
  });
  const pal = PARKS.find(p => p.kind === 'palace');
  if (pal && pal.gate) gens.push({x: (pal.gate.tx + 0.5) * TS, y: (pal.gate.ty + 0.5) * TS, r: 120});
  return (CL = {lamps, wins, gens, fires});
}
/** The glow sprites: a lamp pool, a window glow and a big generator pool (soft radial gradients), built once. */
function lightSprites() {
  if (CLS) return CLS;
  const mk = (n, rgb, a) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d'),
      gr = g.createRadialGradient(n / 2, n / 2, 1, n / 2, n / 2, n / 2);
    gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    gr.addColorStop(0.45, 'rgba(' + rgb + ',' + a * 0.4 + ')');
    gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, n, n);
    return c;
  };
  return (CLS = {
    lamp: mk(76, '255,214,140', 0.95),
    win: mk(18, '255,205,120', 0.8),
    gen: mk(160, '255,226,170', 0.9),
    fire: mk(140, '255,140,50', 0.95)
  });
}
/** True while the city is dark: an apagón, or the blackout mission. */
const blackoutOn = () => !!S.blackout || S.apagonT > 0;
/** How much lamp posts and windows matter this frame: only at night. */
const nightLit = () => lightAt(hourNow()).n > 0.15;
/**
 * Draws the lamp posts on the sidewalks (always: by day they are only poles).
 * Uses: CL, CX, CY, VW, VH, ctx.
 */
function drawLamps() {
  const cl = cityLights();
  for (const l of cl.lamps) {
    const sx = Math.round(l.x - CX),
      sy = Math.round(l.y - CY);
    if (sx < -6 || sx > VW + 6 || sy < -10 || sy > VH + 6) continue;
    ctx.fillStyle = 'rgba(20,10,30,.3)';
    ctx.fillRect(sx, sy, 3, 1);
    ctx.fillStyle = '#4a4650';
    ctx.fillRect(sx - 1, sy - 6, 1, 7);
    ctx.fillStyle = '#6a6672';
    ctx.fillRect(sx - 2, sy - 7, 3, 1);
  }
  if (blackoutOn() && nightLit())
    for (const f of cl.fires) {
      const sx = Math.round(f.x - CX),
        sy = Math.round(f.y - CY);
      if (sx < -12 || sx > VW + 12 || sy < -12 || sy > VH + 12) continue;
      ctx.fillStyle = '#3a2416';
      ctx.fillRect(sx - 4, sy, 8, 2);
      ctx.fillRect(sx - 3, sy - 2, 6, 2);
      ctx.fillStyle = '#1c1c20';
      for (let k = 0; k < 6; k++) ctx.fillRect(sx - 8 + k * 3, sy + 4 + (k % 2), 2, 2); // stones
    }
}
/**
 * Adds the lamp pools, window glows and generator pools to the night light map.
 * @param {CanvasRenderingContext2D} g The light map context (composite mode "lighter" is set here).
 * @param {number} a Night strength, 0..1. Uses: cityLights, lightSprites, blackoutOn, CX, CY, VW, VH.
 */
function cityLightMap(g, a) {
  const cl = cityLights(),
    sp = lightSprites(),
    off = blackoutOn();
  g.globalCompositeOperation = 'lighter';
  if (!off) {
    g.globalAlpha = a * 0.8;
    for (const l of cl.lamps) {
      const sx = l.x - CX,
        sy = l.y - CY;
      if (sx < -40 || sx > VW + 40 || sy < -40 || sy > VH + 40) continue;
      g.drawImage(sp.lamp, Math.round(sx) - 38, Math.round(sy) - 38);
    }
    g.globalAlpha = a * 0.35;
    for (const w of cl.wins) {
      const sx = w.x - CX,
        sy = w.y - CY;
      if (sx < -10 || sx > VW + 10 || sy < -10 || sy > VH + 10) continue;
      g.drawImage(sp.win, Math.round(sx) - 8, Math.round(sy) - 8);
    }
  }
  if (off) {
    for (const f of cl.fires) {
      const sx = f.x - CX,
        sy = f.y - CY;
      if (sx < -110 || sx > VW + 110 || sy < -110 || sy > VH + 110) continue;
      const r = 62 + 8 * Math.sin(S.anim * 9 + f.x);
      g.globalAlpha = a * (0.8 + 0.15 * Math.sin(S.anim * 13 + f.y));
      g.drawImage(sp.fire, Math.round(sx - r), Math.round(sy - r), r * 2, r * 2);
    }
  }
  g.globalAlpha = a * 0.9;
  for (const w of cl.gens) {
    const sx = w.x - CX,
      sy = w.y - CY,
      r = w.r;
    if (sx < -r - 20 || sx > VW + r + 20 || sy < -r - 20 || sy > VH + r + 20) continue;
    g.drawImage(sp.gen, Math.round(sx - r), Math.round(sy - r), r * 2, r * 2);
  }
  g.globalAlpha = 1;
}
/**
 * Draws the lit window panes and the lamp heads on top of the darkened scene (so they glow). In an apagón only some windows
 * show a flickering candle.
 * @param {number} a Night strength, 0..1. Uses: ctx, cityLights, blackoutOn, S.anim.
 */
function drawCityGlow(a) {
  const cl = cityLights(),
    off = blackoutOn();
  ctx.globalCompositeOperation = 'lighter';
  for (const w of cl.wins) {
    if (off && w.r > 0.1) continue;
    const sx = Math.round(w.x - CX),
      sy = Math.round(w.y - CY);
    if (sx < -6 || sx > VW + 6 || sy < -6 || sy > VH + 6) continue;
    ctx.fillStyle = off ? '#ff9a3c' : '#ffd98a';
    ctx.globalAlpha = off ? a * (0.45 + 0.4 * Math.abs(Math.sin(S.anim * 7 + w.x))) : a * 0.85;
    ctx.fillRect(sx, sy, 3, 2);
  }
  if (off)
    for (const f of cl.fires) {
      const sx = Math.round(f.x - CX),
        sy = Math.round(f.y - CY);
      if (sx < -12 || sx > VW + 12 || sy < -16 || sy > VH + 12) continue;
      for (let k = 0; k < 4; k++) {
        const h = 3 + Math.abs(Math.sin(S.anim * (8 + k * 2) + k + f.x)) * 5;
        ctx.globalAlpha = a;
        ctx.fillStyle = k % 2 ? '#ff7a1a' : '#ffc23a';
        ctx.fillRect(sx - 4 + k * 2, Math.round(sy - h), 2, Math.round(h));
      }
    }
  if (!off) {
    ctx.fillStyle = '#fff0b8';
    ctx.globalAlpha = a;
    for (const l of cl.lamps) {
      const sx = Math.round(l.x - CX),
        sy = Math.round(l.y - CY);
      if (sx < -6 || sx > VW + 6 || sy < -10 || sy > VH + 6) continue;
      ctx.fillRect(sx - 2, sy - 7, 3, 1);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
/**
 * The power cut itself: at night, now and then, the grid fails for 70 to 110 seconds. Called every frame from update().
 * Uses/changes: S.apagonT (seconds left, 0 when the power is on), S.apagonCd (seconds until the next one may start), toast, bulletin.
 * @param {number} dt Seconds.
 */
function apagonStep(dt) {
  if (S.mode !== 'play' && S.mode !== 'talk' && S.mode !== 'garage') return;
  if (S.apagonT > 0) {
    S.apagonT -= dt;
    if (S.apagonT <= 0) {
      S.apagonT = 0;
      toast(_t('The lights are back.'), 'good');
      sfxPowerUp();
    }
    return;
  }
  S.apagonCd = (S.apagonCd === undefined ? 45 : S.apagonCd) - dt;
  if (S.apagonCd > 0) return;
  const h = hourNow();
  if (h < 21 && h >= 5) return; // only at night: keep the countdown at zero and start when the night comes
  S.apagonCd = rand(150, 300);
  if (Math.random() < 0.35) return;
  startApagon();
}
/** Starts a power cut now (also used by the tests). Uses/changes: S.apagonT. */
function startApagon() {
  S.apagonT = rand(70, 110);
  toast(_t('¡Apagón! The whole city goes dark. Traffic crawls, people need rides, and the police see less.'), 'warn');
  bulletin('¡Apagón en la ciudad! Se ruega paciencia.', 'Blackout across the city! Please be patient.', false);
  sfxPowerDown();
}
