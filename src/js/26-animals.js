/* ==================== animals ==================== */
// Street animals (chickens, pigs, dogs, cats on wrecks), parked wrecks, world reset, and the drawing of NPCs,
// animals and mission markers. Animals live in the animals array: {k, x, y, dx, dy, sp, state, t, life, ...}.
// Uses S, me, cars, SPOTS, tile helpers. Called from 31-update.js (update*), 32-render.js (draw*), 30-garage.js (resetWorldLife).
/* ==================== animals ==================== */
/**
 * Tells whether the tile at a world position is not solid.
 * @param {number} x world x in pixels.
 * @param {number} y world y in pixels.
 * @returns {boolean} true if the tile type is not in SOLIDT.
 */
function walkable(x, y) {
  const t = tileAt(Math.floor(x / TS), Math.floor(y / TS));
  return !SOLIDT[t];
}
/**
 * Spawns one animal of kind k near the player (260 to 560 px away) at a random spot: a chicken that crosses the road,
 * a running pig (with toast and bulletin), or a sleeping dog on a road tile. Gives up after 30 tries.
 * @param {string} k 'chicken', 'pig' or 'dog'.
 * Uses/changes: animals; reads me, SPOTS.
 */
function spawnAnimal(k) {
  for (let t = 0; t < 30; t++) {
    const p = SPOTS[Math.floor(Math.random() * SPOTS.length)];
    const d = Math.hypot(p.x - me.x, p.y - me.y);
    if (d < 260 || d > 560) continue;
    if (k === 'chicken') {
      animals.push({
        k,
        x: p.x,
        y: p.y,
        dx: p.d[0],
        dy: p.d[1],
        sp: rand(16, 26),
        life: 0,
        flee: 0,
        ph: Math.random() * 6,
        L: 6,
        W: 6,
        state: 'cross',
        saw: false,
        t: 0
      });
      return;
    }
    if (k === 'pig') {
      animals.push({
        k,
        x: p.x,
        y: p.y,
        dx: p.d[0],
        dy: p.d[1],
        sp: 52,
        life: 0,
        flee: 0,
        ph: 0,
        L: 8,
        W: 5,
        state: 'run',
        t: 0
      });
      toast(_t('¡Un cerdo se escapó de un patio! Watch the road.'), 'warn');
      bulletin('Se reporta un cerdo suelto en las calles.', 'A pig is loose in the streets!', false);
      return;
    }
    if (k === 'dog') {
      for (let r = 0; r < 20; r++) {
        const i = ri(0, BX),
          j = ri(0, BY);
        const x = NX(i) + (Math.random() < 0.5 ? -16 : 16),
          y = NY(j) + rand(40, 170) * (Math.random() < 0.5 ? 1 : -1);
        if (
          tileAt(Math.floor(x / TS), Math.floor(y / TS)) === T.ROAD &&
          Math.hypot(x - me.x, y - me.y) > 260 &&
          Math.hypot(x - me.x, y - me.y) < 560
        ) {
          animals.push({
            k: 'dog',
            x,
            y,
            dx: 0,
            dy: 0,
            sp: 55,
            life: 0,
            flee: 0,
            ph: Math.random() * 6,
            L: 7,
            W: 4,
            state: 'sleep',
            t: 0
          });
          return;
        }
      }
      return;
    }
  }
}
/**
 * Finds the closest sidewalk, plaza or grass tile within 6 tiles by searching square rings outward (distance in tiles squared).
 * @param {number} x world x in pixels.
 * @param {number} y world y in pixels.
 * @returns {{x:number,y:number}|null} tile centre in pixels, or null if none found.
 */
function nearestSide(x, y) {
  let best = null,
    bd = 1e9;
  const tx = Math.floor(x / TS),
    ty = Math.floor(y / TS);
  for (let r = 0; r <= 6; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const t = tileAt(tx + dx, ty + dy);
        if (t === T.SIDE || t === T.PLAZA || t === T.GRASS) {
          const d = dx * dx + dy * dy;
          if (d < bd) {
            bd = d;
            best = {x: (tx + dx + 0.5) * TS, y: (ty + dy + 0.5) * TS};
          }
        }
      }
  return best;
}
/**
 * Per-frame animal update: spawn timers (chicken 5 to 10 s, pig 60 to 100 s, dog 6 to 12 s), then movement for each animal
 * by kind. Chickens flee from the player and expire, pigs wander, dogs sleep until a car or the player comes near,
 * then run to the nearest sidewalk and sit. Animals over 800 px away are removed (the mission chicken is kept).
 * @param {number} dt frame time in seconds.
 * Uses/changes: animals, S.chT, S.pgT, S.dgT; reads S.foot, K, me, cars, S.hail.
 */
function updateAnimals(dt) {
  updateZoo(dt);
  updatePigeons(dt);
  S.chT = (S.chT || 0) - dt;
  if (S.chT <= 0) {
    S.chT = rand(5, 10);
    if (animals.filter(a => a.k === 'chicken' && !a.mission).length < 5) spawnAnimal('chicken');
  }
  S.pgT = (S.pgT || rand(40, 70)) - dt;
  if (S.pgT <= 0) {
    S.pgT = rand(60, 100);
    spawnAnimal('pig');
  }
  S.dgT = (S.dgT || 0) - dt;
  if (S.dgT <= 0) {
    S.dgT = rand(6, 12);
    if (animals.filter(a => a.k === 'dog' && a.state === 'sleep').length < 6) spawnAnimal('dog');
  }
  // A0 is the player (car or on foot); spd is the player's speed in pixels per second (on foot: 95 running, 58 walking)
  const A0 = ACT(),
    spd = S.foot ? (S.foot.mv > 0 ? (K.run ? 95 : 58) : 0) : Math.hypot(me.vx, me.vy);
  for (let i = animals.length - 1; i >= 0; i--) {
    const a = animals[i];
    a.t += dt;
    a.life += dt;
    const dm = Math.hypot(a.x - A0.x, a.y - A0.y);
    if (dm > 800 && !a.mission) {
      animals.splice(i, 1);
      continue;
    }
    if (a.k === 'chicken') {
      if (a.mission) {
        // mission chicken: wanders (new random direction every 1.2 s), runs directly away from the player when approached fast
        a.flee -= dt;
        if (dm < 80 && spd > (S.foot ? 70 : 40)) a.flee = 0.8;
        const sp = a.flee > 0 ? 55 : 22;
        if (a.t > 1.2) {
          a.t = 0;
          const d = pick(DIRS);
          a.dx = d[0];
          a.dy = d[1];
        }
        if (a.flee > 0) {
          const dx = a.x - A0.x,
            dy = a.y - A0.y,
            l = Math.hypot(dx, dy) || 1;
          a.dx = dx / l;
          a.dy = dy / l;
        }
        const nx = a.x + a.dx * sp * dt,
          ny = a.y + a.dy * sp * dt;
        if (walkable(nx, ny)) {
          a.x = nx;
          a.y = ny;
        } else {
          a.dx *= -1;
          a.dy *= -1;
        }
        continue;
      }
      // ordinary chicken: walks across the road; flees at triple speed for 0.6 s if the player comes within 44 px fast.
      // state 'done' is set once it has crossed the road and reached the sidewalk; it is then removed after 5 s
      let sp = a.sp;
      if (dm < 44 && spd > 50) a.flee = 0.6;
      if (a.flee > 0) {
        a.flee -= dt;
        sp *= 3;
      }
      const nx = a.x + a.dx * sp * dt,
        ny = a.y + a.dy * sp * dt,
        tt = tileAt(Math.floor(nx / TS), Math.floor(ny / TS));
      if (!SOLIDT[tt]) {
        a.x = nx;
        a.y = ny;
        if (tt === T.ROAD) a.saw = true;
        else if (a.saw && tt === T.SIDE && a.state === 'cross') {
          a.state = 'done';
          a.t = 0;
        }
      } else {
        a.dx *= -1;
        a.dy *= -1;
        a.sp = Math.max(a.sp, 16);
      }
      if (a.state === 'done' && a.t > 5) animals.splice(i, 1);
      else if (a.life > 30) animals.splice(i, 1);
    } else if (a.k === 'pig') {
      // A pig trots in short runs and stops to sniff in between, instead of turning at random every second.
      if (a.pause > 0) {
        a.pause -= dt;
        a.mv = 0;
      } else {
        if (a.t > rand(1.4, 2.8)) {
          a.t = 0;
          if (Math.random() < 0.45) a.pause = rand(0.7, 1.6);
          else if (Math.random() < 0.5) {
            const d = pick(DIRS);
            a.dx = d[0];
            a.dy = d[1];
          }
        }
        const nx = a.x + a.dx * 34 * dt,
          ny = a.y + a.dy * 34 * dt;
        if (walkable(nx, ny)) {
          a.x = nx;
          a.y = ny;
          a.mv = 1;
        } else {
          const d = pick(DIRS);
          a.dx = d[0];
          a.dy = d[1];
          a.pause = 0.3;
        }
      }
      if (a.life > 26) animals.splice(i, 1);
    } else if (a.k === 'dog') {
      if (a.state === 'sleep') {
        let wake = S.hail > 0 && dm < 110;
        if (!wake)
          for (const c of cars) {
            if (c.static) continue;
            if (Math.hypot(c.x - a.x, c.y - a.y) < 52 && Math.hypot(c.vx, c.vy) > 5) {
              wake = true;
              break;
            }
          }
        if (!wake && dm < 52 && spd > 5) wake = true;
        if (wake) {
          a.state = 'flee';
          a.tgt = nearestSide(a.x, a.y) || {x: a.x + 20, y: a.y};
          if (dm < 120) ftxt(a.x, a.y - 10, _t('¡Guau!'), '#e0b48c');
        }
      } else if (a.state === 'flee') {
        const dx = a.tgt.x - a.x,
          dy = a.tgt.y - a.y,
          l = Math.hypot(dx, dy);
        if (l < 4) {
          a.state = 'sit';
          a.t = 0;
        } else {
          a.x += (dx / l) * a.sp * dt;
          a.y += (dy / l) * a.sp * dt;
        }
      } else if (a.state === 'sit' && a.t > 25) animals.splice(i, 1);
    }
  }
}
/* wrecks with cats */
/**
 * Places up to 10 static wrecked cars at sidewalk spots, spaced at least 220 px apart and away from stops and the garage;
 * about 75% get a cat. Wrecks are pushed to cars with static: true.
 * Uses/changes: cars; reads SPOTS, paradas, GARAGE_Z.
 */
function makeWrecks() {
  const used = [];
  for (let t = 0; t < 300 && used.length < 10; t++) {
    const p = SPOTS[Math.floor(Math.random() * SPOTS.length)];
    if (
      used.some(u => Math.hypot(u.x - p.x, u.y - p.y) < 220) ||
      paradas.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 60) ||
      Math.hypot(p.x - GARAGE_Z.x, p.y - GARAGE_Z.y) < 150
    )
      continue;
    const horiz = p.d[1] !== 0,
      a = horiz ? (Math.random() < 0.5 ? 0 : Math.PI) : Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
    if (
      !(horiz
        ? tileAt(p.tx - 1, p.ty) === T.SIDE && tileAt(p.tx + 1, p.ty) === T.SIDE
        : tileAt(p.tx, p.ty - 1) === T.SIDE && tileAt(p.tx, p.ty + 1) === T.SIDE)
    )
      continue;
    used.push(p);
    const seed = ri(1, 9999);
    const spr = carSprite({
      t: 'alm',
      col: pick(['#8a7f70', '#7d8a7a', '#8a6f6f', '#6f7f8a']),
      seed,
      rust: 34,
      door: '#9a8a7a'
    });
    cars.push({
      kind: 'wreck',
      static: true,
      x: p.x,
      y: p.y,
      a,
      vx: 0,
      vy: 0,
      L: spr.L,
      W: spr.W,
      mass: 40,
      spr,
      cat: Math.random() < 0.75,
      ctrl: {thr: 0, str: 0, hand: false},
      spec: SPEC.civ,
      pax: null,
      stuck: 0
    });
  }
}
/**
 * Per-frame: a cat on a wreck jumps off and runs to the nearest sidewalk when the player hails nearby or drives past fast.
 * Also moves running cats and removes them after 7 s.
 * Uses/changes: cars (cat flag), animals; reads me, S.hail.
 */
function updateWrecks(dt) {
  for (const c of cars) {
    if (!c.static || !c.cat) continue;
    const dm = Math.hypot(c.x - me.x, c.y - me.y);
    if ((S.hail > 0 && dm < 90) || (dm < 38 && Math.hypot(me.vx, me.vy) > 20)) {
      c.cat = false;
      animals.push({
        k: 'cat',
        x: c.x,
        y: c.y,
        dx: c.d ? c.d[0] : 1,
        dy: 0,
        sp: 46,
        life: 0,
        L: 4,
        W: 3,
        state: 'run',
        t: 0,
        tgt: nearestSide(c.x + 30, c.y + 30)
      });
      ftxt(c.x, c.y - 12, _t('¡Miau!'), '#ffb347');
    }
  }
  for (let i = animals.length - 1; i >= 0; i--) {
    const a = animals[i];
    if (a.k !== 'cat') continue;
    const t = a.tgt || {x: a.x + 30, y: a.y};
    const dx = t.x - a.x,
      dy = t.y - a.y,
      l = Math.hypot(dx, dy) || 1;
    a.x += (dx / l) * a.sp * dt;
    a.y += (dy / l) * a.sp * dt;
    if (a.life > 7) animals.splice(i, 1);
  }
}
/**
 * Resets mission, on-foot, buff and animal state for a new world (called from 30-garage.js), then makes wrecks,
 * parked cars and 6 sleeping dogs, and resets romance state through window.__romReset if it exists.
 * Uses/changes: S (foot, mission, mpts, done, blackout, buff, missionPay), animals, cars.
 */
function resetWorldLife() {
  S.foot = null;
  S.mission = null;
  S.mpts = [];
  S.done = {};
  S.blackout = false;
  S.buff = 0;
  S.treat = 0;
  S.missionPay = 0;
  animals.length = 0;
  makeWrecks();
  makeParked();
  for (let i = 0; i < 6; i++) spawnAnimalNear('dog');
  window.__romReset && window.__romReset();
}
/**
 * Spawns a sleeping dog on a road tile more than 300 px from the player. Only the 'dog' kind is supported; k is not used.
 * @param {string} k animal kind (ignored).
 * Uses/changes: animals.
 */
function spawnAnimalNear(k) {
  for (let t = 0; t < 40; t++) {
    const i = ri(0, BX),
      j = ri(0, BY),
      x = NX(i) + (Math.random() < 0.5 ? -16 : 16),
      y = NY(j) + rand(40, 170) * (Math.random() < 0.5 ? 1 : -1);
    if (tileAt(Math.floor(x / TS), Math.floor(y / TS)) === T.ROAD && Math.hypot(x - me.x, y - me.y) > 300) {
      animals.push({
        k: 'dog',
        x,
        y,
        dx: 0,
        dy: 0,
        sp: 55,
        life: 0,
        flee: 0,
        ph: Math.random() * 6,
        L: 7,
        W: 4,
        state: 'sleep',
        t: 0
      });
      return;
    }
  }
}
/* ---- drawing ---- */
/**
 * Draws a person in the same size and style as the player (see drawFolk) at a screen position.
 * @param {number} sx screen x in pixels.
 * @param {number} sy screen y in pixels.
 * @param {string} shirt shirt colour.
 * @param {string} [hair] hair colour; default dark. @param {boolean} [hat] true for a cap.
 * Uses/changes: draws on ctx.
 */
function drawPerson(sx, sy, shirt, hair, hat) {
  // the same figure as the player and the pedestrians; gender and skin follow from the colours, so each NPC always looks the same
  let h = 0;
  for (const ch of shirt + (hair || '')) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  drawFolk(
    sx,
    sy,
    {
      g: h % 2 ? 'f' : 'm',
      s: 1,
      skin: SKINS[h % SKINS.length],
      hair: hair || '#2a1b2d',
      pants: ['#2a2a3a', '#3a4a6a', '#5a4a3a', '#2f4a3a'][h % 4],
      hat: hat ? 1 : 0
    },
    shirt,
    0,
    0
  );
}
/**
 * Draws every NPC on screen with its props (stall, table and so on), a bobbing marker (? for a free mission, check for done, ... for gossip)
 * and the name when the player is within 80 px.
 * Uses/changes: draws on ctx; reads NPCS, CX, CY, S.mission, S.done, S.anim.
 */
function drawNPCs() {
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  for (const n of NPCS) {
    const sx = Math.round(n.x - CX),
      sy = Math.round(n.y - CY);
    if (sx < -24 || sx > VW + 24 || sy < -30 || sy > VH + 24) continue;
    const R = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(sx + x, sy + y, w, h);
    };
    if (VENDOR_TYPES.includes(n.type) && drawVendor(n, R, sx, sy)) {
      // drawn by drawVendor (26d-vendors.js)
    } else if (n.type === 'domino') {
      // three old men in full size round a wooden table: the one behind is drawn first so the table hides his legs
      drawPerson(sx, sy - 6, '#e8e0c8', '#d8d8d8', true);
      R(-9, -3, 18, 10, '#6b3f22');
      R(-9, -3, 18, 1, '#8a5a3a');
      R(-9, 6, 18, 1, '#3f2412');
      R(-6, -1, 3, 5, '#f4f0e0');
      R(-6, 1, 3, 1, '#222');
      R(-1, 0, 5, 3, '#f4f0e0');
      R(1, 0, 1, 3, '#222');
      R(5, -1, 2, 2, '#222');
      R(4, 3, 2, 2, '#f4f0e0');
      drawPerson(sx - 14, sy + 2, '#9bc4d8', '#bbb');
      drawPerson(sx + 14, sy + 2, '#e0a060', '#eee', true);
    } else if (n.type === 'icecream') {
      // a cart under a striped umbrella, with a cone on the counter
      R(-8, 0, 16, 6, '#f4f0e0');
      R(-8, 0, 16, 1, '#fff');
      R(-8, 4, 16, 2, '#ff9ac0');
      R(-6, 1, 3, 2, '#9be3c4');
      R(-1, 1, 3, 2, '#ff9ac0');
      R(-1, -5, 2, 5, '#6b4a2a');
      for (let k = 0; k < 6; k++) R(-9 + k * 3, -12, 3, 4, k % 2 ? '#fff' : '#ff7aa2');
      R(-9, -9, 18, 1, '#c8223a');
      R(3, -3, 3, 3, '#ff9ac0');
      R(4, -1, 1, 2, '#d9a066');
      drawPerson(sx + 13, sy, n.col, '#2a1b2d');
    } else if (n.type === 'food') {
      // a griddle with an awning, steaming
      R(-8, 0, 16, 6, '#7a3f2a');
      R(-8, 0, 16, 1, '#b86a4a');
      R(-6, -2, 5, 2, '#d9a066');
      R(0, -2, 5, 2, '#8a5a3a');
      R(-9, -11, 2, 11, '#6b5a42');
      R(7, -11, 2, 11, '#6b5a42');
      R(-10, -12, 20, 3, '#e8453c');
      R(-10, -9, 20, 1, '#a82a22');
      R(-3, -6 - Math.round(Math.abs(Math.sin(S.anim * 2))), 1, 3, 'rgba(255,255,255,.55)');
      R(2, -7 - Math.round(Math.abs(Math.sin(S.anim * 2 + 1))), 1, 3, 'rgba(255,255,255,.45)');
      drawPerson(sx + 13, sy, n.col, '#caa');
    } else if (n.type === 'fuel') {
      // a man with two yellow jerry cans on a crate
      R(-8, 1, 14, 5, '#6b4a2a');
      R(-8, 1, 14, 1, '#8a6540');
      R(-6, -5, 5, 6, '#e0b030');
      R(-6, -5, 5, 1, '#b88a20');
      R(-5, -7, 2, 2, '#444');
      R(0, -4, 5, 5, '#d98a2a');
      R(1, -6, 2, 2, '#444');
      drawPerson(sx + 12, sy, n.col, '#2a1b2d');
    } else if (n.type === 'coffee') {
      R(-7, 0, 14, 4, '#7a3f2a');
      R(-7, 0, 14, 1, '#b86a4a');
      R(-2, -3, 3, 3, '#fff');
      R(-1, -7 - Math.round(Math.sin(S.anim * 3)), 1, 3, 'rgba(255,255,255,.6)');
      drawPerson(sx, sy - 5, '#d98a8a', '#222');
    } else if (n.type === 'florist') {
      R(-8, 0, 16, 5, '#3f8f4a');
      [-6, -3, 0, 3, 6].forEach((o, k) =>
        R(o - 1, -4 + (k % 2), 3, 3, ['#e8453c', '#ffd166', '#ff7aa2', '#fff', '#9b6bd0'][k])
      );
      drawPerson(sx + 10, sy, '#7bd88f', '#2a1b2d');
    } else if (n.type === 'tailor') {
      R(-9, -10, 2, 14, '#8a5a3a');
      R(-9, -10, 18, 2, '#8a5a3a');
      R(-6, -8, 5, 9, '#c8223a');
      R(1, -8, 5, 9, '#f4f0e0');
      drawPerson(sx + 12, sy, '#ffd166', '#aaa');
    } else if (n.type === 'realtor') {
      R(-6, -2, 2, 10, '#6b5a42');
      R(-8, -8, 14, 6, '#fff');
      R(-8, -8, 14, 1, '#c33');
      drawPerson(sx + 9, sy, '#335', '#2a1b2d');
    } else {
      drawPerson(sx, sy, n.col, n.type === 'fixer' ? '#caa' : '#2a1b2d', n.type === 'zoo' || n.type === 'guard');
      if (n.type === 'palace') R(4, 0, 5, 4, '#6b4a2a');
      if (n.type === 'guard') R(-5, -2, 1, 8, '#222');
      if (n.type === 'fixer') {
        R(3, -3, 1, 5, '#ff9f1c');
        R(2, -4, 3, 1, '#ff9f1c');
      }
    }
    const by = sy - 18 - Math.round(Math.sin(S.anim * 4 + n.x));
    if (n.type === 'giver' && !S.mission && !S.done[n.mid]) {
      ctx.fillStyle = '#000';
      ctx.fillRect(sx - 4, by - 1, 9, 10);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(sx - 3, by, 7, 8);
      ctx.fillStyle = '#2a1b2d';
      ctx.fillText('?', sx + 1, by + 7);
    } else if (n.type === 'giver' && S.done[n.mid]) {
      ctx.fillStyle = '#7bd88f';
      ctx.fillRect(sx - 2, by + 2, 5, 5);
      ctx.fillStyle = '#000';
      ctx.fillText('✔', sx + 1, by + 7);
    } else if (n.type === 'gossip') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(sx - 4, by + 1, 9, 6);
      ctx.fillStyle = '#000';
      ctx.fillText('...', sx + 1, by + 6);
    }
    if (Math.hypot(n.x - me.x, n.y - me.y) < 80) {
      ctx.fillStyle = '#000';
      ctx.fillText(n.name.slice(0, 22), sx + 1, sy + 14);
      ctx.fillStyle = '#fff';
      ctx.fillText(n.name.slice(0, 22), sx, sy + 13);
    }
  }
}
/**
 * Draws all animals on screen by kind; sleeping dogs show z letters, the mission chicken has a bobbing marker.
 * Uses/changes: draws on ctx; reads animals, CX, CY, S.anim.
 */
function drawAnimals() {
  for (const a of animals) {
    const sx = Math.round(a.x - CX),
      sy = Math.round(a.y - CY);
    if (sx < -12 || sx > VW + 12 || sy < -12 || sy > VH + 12) continue;
    // The sprites are drawn facing right; when the animal walks to the left they are mirrored, so nothing walks backwards.
    if (a.dx < -0.2) a.face = -1;
    else if (a.dx > 0.2) a.face = 1;
    const fc = a.state === 'sleep' ? 1 : a.face || 1,
      R = (x, y, w, h, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(fc < 0 ? sx - x - w + 1 : sx + x, sy + y, w, h);
      };
    R(-3, 1, 7, 2, 'rgba(20,10,30,.3)');
    if (a.k === 'chicken') {
      const f = Math.floor(S.anim * 10) % 2;
      R(-2, -2, 4, 3, a.mission ? '#ffe9a8' : '#f4f0e0');
      R(2, -3, 2, 2, '#f4f0e0');
      R(4, -3, 1, 1, '#ff9f1c');
      R(2, -4, 1, 1, '#d33');
      R(-1 + f, 1, 1, 2, '#ff9f1c');
      if (a.mission) {
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(sx - 1, sy - 12 - Math.round(Math.sin(S.anim * 6)), 3, 3);
      }
    } else if (a.k === 'pig') {
      const step = a.mv ? Math.floor(S.anim * 9) % 2 : 0;
      if (Math.abs(a.dy) > Math.abs(a.dx) && a.state !== 'sleep') {
        // walking up or down the screen: body upright, snout at the front
        const up = a.dy < 0;
        R(-2, -4, 5, 8, '#ffb6c1');
        R(-2, up ? -6 : 4, 5, 2, '#ff9aa8');
        R(up ? -1 : 0, up ? -5 : 5, 1, 1, '#7a3a48');
        R(-3, -3 + step, 1, 2, '#c87080');
        R(3, -3 + (1 - step), 1, 2, '#c87080');
        R(-3, 1 + (1 - step), 1, 2, '#c87080');
        R(3, 1 + step, 1, 2, '#c87080');
        R(0, up ? 4 : -5, 1, 1, '#ff7a8a');
      } else {
        R(-4, -2, 8, 5, '#ffb6c1');
        R(4, -1, 2, 3, '#ff9aa8');
        R(5, 0, 1, 1, '#7a3a48');
        R(2, -3, 2, 1, '#ff9aa8');
        R(-5, 0 + (a.mv ? step - 1 : 0), 1, 1, '#ff7a8a');
        R(-3 + step, 3, 1, 1, '#c87080');
        R(-1 + (1 - step), 3, 1, 1, '#c87080');
        R(1 + step, 3, 1, 1, '#c87080');
        R(3 + (1 - step), 3, 1, 1, '#c87080');
      }
    } else if (a.k === 'dog') {
      if (a.state === 'sleep') {
        R(-4, -1, 8, 4, '#a8794a');
        R(3, -1, 3, 3, '#8a5f38');
        R(-4, -1, 1, 1, '#6a4a28');
        ctx.font = 'bold 7px monospace';
        ctx.fillStyle = '#fff';
        ctx.fillText('z', sx + 5, sy - 4 - Math.round(Math.sin(S.anim * 2) * 1.5));
        ctx.fillText('Z', sx + 8, sy - 8 - Math.round(Math.sin(S.anim * 2 + 1) * 1.5));
      } else {
        R(-4, -2, 7, 4, '#a8794a');
        R(3, -3, 3, 3, '#8a5f38');
        R(-5, -3, 1, 2, '#6a4a28');
      }
    } else if (a.k === 'cat') {
      R(-2, -2, 4, 3, '#ff9f4a');
      R(2, -3, 2, 2, '#ff9f4a');
      R(2, -4, 1, 1, '#ff9f4a');
      R(-3, -3, 1, 3, '#ff9f4a');
    }
  }
}
/**
 * Draws a cat sitting on a wreck.
 * @param {Object} c the wreck (not used in the body).
 * @param {number} sx screen x in pixels.
 * @param {number} sy screen y in pixels.
 * Uses/changes: draws on ctx.
 */
function drawCatOnWreck(c, sx, sy) {
  ctx.fillStyle = '#ff9f4a';
  ctx.fillRect(sx - 2, sy - 2, 4, 3);
  ctx.fillRect(sx + 2, sy - 4, 3, 3);
  ctx.fillRect(sx + 2, sy - 5, 1, 1);
  ctx.fillRect(sx + 4, sy - 5, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillRect(sx + 3, sy - 3, 1, 1);
}
/**
 * Draws mission point markers (light beam, bobbing square, label when within 130 px) and, for the wifi mission,
 * expanding rings around the live hotspot when it is within 300 px.
 * Uses/changes: draws on ctx; reads S.mpts, S.mission, CX, CY, S.anim.
 */
function drawMpts() {
  for (const p of S.mpts) {
    if (p.hidden) continue;
    const sx = Math.round(p.x - CX),
      sy = Math.round(p.y - CY);
    if (sx < -20 || sx > VW + 20 || sy < -50 || sy > VH + 20) continue;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(179,136,255,.45)';
    ctx.fillRect(sx - 1, sy - 38, 3, 38);
    ctx.globalCompositeOperation = 'source-over';
    const b = Math.round(Math.sin(S.anim * 5));
    ctx.fillStyle = '#000';
    ctx.fillRect(sx - 4, sy - 46 + b, 9, 9);
    ctx.fillStyle = '#b388ff';
    ctx.fillRect(sx - 3, sy - 45 + b, 7, 7);
    ctx.fillStyle = '#fff';
    ctx.fillRect(sx - 1, sy - 43 + b, 3, 3);
    if (Math.hypot(p.x - me.x, p.y - me.y) < 130) {
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(p.label.slice(0, 34), sx + 1, sy - 50);
      ctx.fillStyle = '#e6d8ff';
      ctx.fillText(p.label.slice(0, 34), sx, sy - 51);
    }
  }
  const M = S.mission;
  if (M && M.id === 'wifi') {
    const w = M.d.spots[M.d.live],
      dm = Math.hypot(w.x - me.x, w.y - me.y);
    // The three dead hotspots show as dim grey routers from afar, so the player can see where the signal may hop to.
    M.d.spots.forEach((q, i) => {
      if (i === M.d.live || Math.hypot(q.x - me.x, q.y - me.y) > 420) return;
      const qx = Math.round(q.x - CX),
        qy = Math.round(q.y - CY);
      ctx.fillStyle = 'rgba(150,170,180,.55)';
      ctx.fillRect(qx - 4, qy - 3, 9, 5);
      ctx.fillRect(qx, qy - 9, 1, 6);
      ctx.fillStyle = 'rgba(255,90,90,.9)';
      ctx.fillRect(qx + 2, qy - 2, 1, 1);
    });
    // The live hotspot: a tall cyan beam and a pulsing signal icon that can be seen from far away.
    {
      const lx = Math.round(w.x - CX),
        ly = Math.round(w.y - CY);
      if (lx > -60 && lx < VW + 60 && ly > -70 && ly < VH + 60) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(51,224,255,' + (0.3 + 0.12 * Math.sin(S.anim * 6)) + ')';
        ctx.fillRect(lx - 2, ly - 60, 5, 60);
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#33e0ff';
        ctx.lineWidth = 2;
        for (let k = 1; k <= 3; k++) {
          ctx.globalAlpha = k === 1 + (Math.floor(S.anim * 3) % 3) ? 1 : 0.35;
          ctx.beginPath();
          ctx.arc(lx, ly - 40, k * 4, Math.PI * 1.25, Math.PI * 1.75);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#33e0ff';
        ctx.fillRect(lx - 1, ly - 38, 3, 3);
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText('WiFi', lx + 1, ly - 55);
        ctx.fillStyle = '#9ff1ff';
        ctx.fillText('WiFi', lx, ly - 56);
      }
    }
    if (dm < 300) {
      const sx = w.x - CX,
        sy = w.y - CY;
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const r = (S.anim * 30 + k * 18) % 54;
        ctx.strokeStyle = 'rgba(51,224,255,' + 0.6 * (1 - r / 54) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(sx), Math.round(sy), r, 0, 7);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(51,224,255,.5)';
      ctx.beginPath();
      ctx.arc(Math.round(sx), Math.round(sy), 46, 0, 7);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}
