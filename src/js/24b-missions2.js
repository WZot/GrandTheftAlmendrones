/* ==================== three more missions: El Balsero, Radio Pirata, El Fotógrafo ==================== */
/*
 * They use the same machinery as the other missions (MD, MPT, startMission, updateMissions, missionLines in 24-missions.js, which call
 * startMission2, updateMissions2 and missionLines2 here) and are not saved in the middle of the mission: a loaded game starts them again.
 *   balsero  After dark a family waits at a marker. Take them to a cove on the beach and unload them there (3 s). A coast guard patrol boat
 *            offshore sweeps the beach with a searchlight: if the beam reaches the car (and nothing blocks the view) for a moment, the
 *            family is caught. The sea wall and the buildings hide you, the open beach does not.
 *   radio    Hide three antennas: stay still at each marker for 5 s. A CDR informer patrols near the antennas; if he sees you installing,
 *            the install is blown (and the police take notice). Three blown installs, or 5 minutes, and the mission fails.
 *   photo    A foreign photographer rides along to six scenes. Park slowly inside each ring, pointing the way the arrow shows: the better
 *            the frame the more stars (3 = perfect). A bump since the last shot costs a star.
 * Depends on: S, me, ACT, actSpeed, mkPt, rmPt, rsp, MD, MPT, BEACHES, MCH, TS, paradas, peds, spawnPed, clearLine, lightAt, headCone, tone, nz.
 */
Object.assign(MD, {
  balsero: {
    title: 'El Balsero',
    giver: 'Rolando',
    rew: 260,
    en: 'After dark, take a family to the beach unseen. A coast guard boat sweeps the shore with a searchlight: stay behind the wall and the buildings, then dash when the beam is away.',
    es: 'Una familia quiere llegar a la playa esta noche, sin que los vea la guardia. Yo no sé nada, ¿y tú? Espera a que oscurezca, mijo.'
  },
  radio: {
    title: 'Radio Pirata',
    giver: 'Bebo',
    rew: 220,
    en: 'Hide three antennas for a pirate radio: stay still at each marker for 5 s. A CDR informer patrols nearby: if he sees you, the install is blown.',
    es: 'Quiero montar una radio pirata, compadre. Tres antenas escondidas por el barrio. Cuidado con el chivato del CDR: tiene ojos en todas partes.'
  },
  photo: {
    title: 'El Fotógrafo',
    giver: 'Mr. Dalton',
    rew: 240,
    en: 'A foreign photographer wants six scenes. Park slowly in each ring, pointing the way of the arrow: the better the frame, the more he pays.',
    es: 'Soy fotógrafo de una revista extranjera. Quiero La Habana de verdad: seis escenas, con el carro bien puesto en el cuadro. Despacio, por favor.'
  }
});
const FAR = {x: -1e5, y: -1e5, name: '-'}; // the destination of a mission passenger: never reached, the mission drops them itself
const ARROWS = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
const BEAM_RANGE = 520,
  BEAM_HALF = 0.19,
  BEAM_SPEED = 0.62;
/**
 * Called by startMission before the mission exists: checks what a mission needs. The photographer rides in the car, so it needs a taxi with a free seat.
 * @param {string} id Mission id. @returns {boolean} False (with a toast) if the mission cannot start now.
 */
function startCheck2(id) {
  if (id === 'photo' && (S.foot || me.pax.length >= capacity())) {
    toast(_t('The photographer needs a seat in your taxi. Come back in the car with a free seat.'), 'warn');
    return false;
  }
  return true;
}
/** @returns {boolean} True between 21:00 and 04:00, when the family leaves and the beam is visible. */
const isDark = () => {
  const h = hourNow();
  return h >= 21 || h < 4;
};
/**
 * Sets up the data and markers of the three missions. Called by startMission for ids it does not know.
 * @param {string} id Mission id. Uses/changes: S.mission.d, S.mpts, me.pax, peds.
 */
function startMission2(id) {
  const M = S.mission,
    d = M.d;
  if (id === 'balsero') {
    d.det = 0;
    d.un = 0;
    d.maxdet = 0;
    mkPt('family', rsp(500, 2000), 'The family (after dark)', {r: 40});
  } else if (id === 'radio') {
    d.inst = 0;
    d.prog = 0;
    d.det = 0;
    d.burn = 0;
    d.tl = 320;
    for (let k = 0; k < 3; k++) mkPt('antenna', rsp(250, 1900), 'Antenna ' + (k + 1), {r: 44, i: k});
    const a = S.mpts[0],
      sp = SPOTS.filter(s => Math.hypot(s.x - a.x, s.y - a.y) < 240),
      s0 = sp.length ? pick(sp) : a,
      p = spawnPed(s0.x, s0.y);
    p.par = 1;
    p.mis = 1;
    p.col = '#2b2b33';
    p.sp = 0;
    d.sn = p;
    d.snT = null;
  } else if (id === 'photo') {
    const lms = paradas.filter(p => p.lm && Math.hypot(p.x - me.x, p.y - me.y) > 200),
      sc = [];
    while (sc.length < 6 && lms.length) sc.push(lms.splice(Math.floor(Math.random() * lms.length), 1)[0]);
    while (sc.length < 6) sc.push(rsp(300, 2200));
    d.ang = sc.map(() => (ri(0, 7) * Math.PI) / 4);
    d.shots = [];
    d.hold = 0;
    d.bump = 0;
    d.scenes = sc.map(p => ({x: p.x, y: p.y, name: p.name || 'a street corner'}));
    me.pax.push({photo: true, dest: FAR, fare: 0, est: 99, t: 0, col: '#e8e0c8', bail: 0});
    mkPt('scene', d.scenes[0], 'Scene 1: ' + d.scenes[0].name, {r: 48, i: 0});
    toast(_t('The photographer climbs in with his camera. Scene 1: {0}.', d.scenes[0].name), 'good');
  }
}
Object.assign(MPT, {
  family: o => {
    const M = S.mission,
      d = M.d;
    if (S.foot || me.pax.length >= capacity()) {
      toast(_t('You need a taxi with a free seat for the family.'), 'warn');
      return;
    }
    if (!isDark()) {
      showTalk(
        _t('The family'),
        _t(
          '"Todavía hay luz, señor. Salimos de noche, cuando la guardia no ve bien."<br><i>(They leave after dark, from 21:00.)</i>'
        ),
        [
          {
            label: 'Wait until dark',
            fn: () => {
              const h = hourNow();
              S.clock += ((((21 - h) % 24) + 24) % 24) * 15;
              toast(_t('Night falls. The family is ready.'), 'good');
            }
          },
          {label: 'Later', pink: 1}
        ]
      );
      return;
    }
    me.pax.push({bal: true, dest: FAR, fare: 0, est: 99, t: 0, col: '#8fd3ff', bail: 0});
    M.stage = 1;
    rmPt(o);
    const b = pick(BEACHES),
      cx = ((b.x0 + b.x1) / 2 + rand(-6, 6)) * TS;
    d.cove = {x: cx, y: (MCH + 2.6) * TS};
    d.boat = {x: cx + rand(-140, 140), y: (MCH + 13) * TS, b0: Math.random() * 6.28};
    mkPt('cove', d.cove, 'Beach cove: unload quietly', {r: 46});
    toast(
      _t('The family climbs in, silent. A patrol boat sweeps the beach with a searchlight: wait for the beam to pass.'),
      'good'
    );
  },
  cove: () => toast(_t('Stop here with the family aboard. They need 3 seconds to get out, quietly.')),
  antenna: () => toast(_t('Stay still inside the ring for 5 seconds while the antenna goes up.')),
  scene: () => toast(_t('Park slowly inside the ring and point the car the way the arrow shows.')),
  studio: () => {
    completeMission(Math.max(0, 40 - S.mission.d.burn * 20));
    toast(_t('¡Radio Pirata está en el aire! The neighbourhood is dancing.'), 'good');
  }
});
/**
 * Called by completeMission and failMission: removes the passengers and the informer of these missions and hides the flash.
 */
function cleanupMission2() {
  me.pax = me.pax.filter(p => !p.bal && !p.photo);
  for (let i = peds.length - 1; i >= 0; i--) if (peds[i].mis) peds.splice(i, 1);
}
/**
 * A hit by the beam of the patrol boat? Needs range, the right angle and a clear line from the boat (the wall and the buildings stop it).
 * @param {object} b The boat, b.b0 the starting angle. @param {number} t Mission time. @returns {boolean}
 */
function beamHits(b, t) {
  const A0 = ACT(),
    dx = A0.x - b.x,
    dy = A0.y - b.y;
  if (Math.hypot(dx, dy) > BEAM_RANGE) return false;
  const diff = Math.abs(wrapA(Math.atan2(dy, dx) - (b.b0 + t * BEAM_SPEED)));
  if (diff > BEAM_HALF) return false;
  if (tileAt(Math.floor(A0.x / TS), Math.floor(A0.y / TS)) === T.GARAGE) return false;
  return beamClear(b.x, b.y, A0.x, A0.y);
}
/** Like clearLine, but the sea does not block the view (the boat floats on it). */
function beamClear(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
  for (let i = 1; i < n; i++) {
    const tx = Math.floor((x0 + ((x1 - x0) * i) / n) / TS),
      ty = Math.floor((y0 + ((y1 - y0) * i) / n) / TS);
    if (solidTile(tx, ty) && tileAt(tx, ty) !== T.SEA) return false;
  }
  return true;
}
/**
 * Per-frame logic of the three missions. Called from updateMissions in 24-missions.js. Uses/changes: S.mission, S.mpts, S.heat, peds.
 * @param {number} dt Seconds.
 */
function updateMissions2(dt) {
  const M = S.mission;
  if (!M) {
    for (let i = peds.length - 1; i >= 0; i--) if (peds[i].mis) peds.splice(i, 1);
    return;
  }
  const d = M.d,
    A0 = ACT(),
    sp = actSpeed();
  if (M.id === 'balsero' && M.stage === 1) {
    if (!me.pax.some(p => p.bal)) return failMission('You lost the family.');
    if (hourNow() >= 4 && hourNow() < 21) return failMission('Dawn came: the guard sees everything.');
    if (beamHits(d.boat, M.t)) d.det += 260 * dt;
    else d.det = Math.max(0, d.det - 25 * dt);
    d.maxdet = Math.max(d.maxdet, d.det);
    if (d.det >= 100) {
      S.heat = Math.max(S.heat, 1);
      return failMission('¡La guardia los vio! The family was caught in the beam.');
    }
    const near = Math.hypot(me.x - d.cove.x, me.y - d.cove.y) < 46 && sp < 40 && !S.foot;
    d.un = near ? d.un + dt : Math.max(0, d.un - dt);
    if (d.un >= 3) {
      me.pax = me.pax.filter(p => !p.bal);
      sfxBoard();
      completeMission(d.maxdet < 40 ? 80 : 0);
    }
  }
  if (M.id === 'radio') {
    d.tl -= dt;
    if (d.tl <= 0) return failMission('Out of time.');
    const sn = d.sn;
    if (sn && peds.includes(sn)) {
      // the informer strolls between sidewalk spots near the antennas, never through a wall
      if (!d.snT || Math.hypot(sn.x - d.snT.x, sn.y - d.snT.y) < 6) {
        const open = S.mpts.filter(p => p.kind === 'antenna'),
          anchor = open.length ? open[Math.floor(M.t / 25) % open.length] : A0,
          c = SPOTS.filter(
            s =>
              Math.hypot(s.x - sn.x, s.y - sn.y) < 220 &&
              Math.hypot(s.x - anchor.x, s.y - anchor.y) < 320 &&
              clearLine(sn.x, sn.y, s.x, s.y)
          );
        d.snT = c.length ? pick(c) : null;
        d.snW = (d.snW || 0) + 1;
      }
      if (d.snT) {
        const dx = d.snT.x - sn.x,
          dy = d.snT.y - sn.y,
          dd = Math.hypot(dx, dy) || 1;
        sn.x += (dx / dd) * 30 * dt;
        sn.y += (dy / dd) * 30 * dt;
        sn.dx = dx > 0 ? 1 : -1;
        sn.ph += dt * 6;
      }
      sn.flee = 0;
    }
    const ant = S.mpts.find(p => p.kind === 'antenna' && Math.hypot(A0.x - p.x, A0.y - p.y) < p.r);
    if (ant && sp < 30) {
      d.prog += dt;
      const seen = sn && Math.hypot(sn.x - A0.x, sn.y - A0.y) < 170 && clearLine(sn.x, sn.y, A0.x, A0.y);
      d.det = seen ? d.det + 38 * dt : Math.max(0, d.det - 15 * dt);
      if (d.det >= 100) {
        d.det = 0;
        d.prog = 0;
        d.burn++;
        S.heat = Math.max(S.heat, 1.2);
        if (d.burn >= 3) return failMission('Burned by the informer.');
        toast(_t('¡Chivato! The informer saw you. The install is blown, and the police take notice.'), 'warn');
        if (sn) {
          const far = SPOTS.filter(
            s => Math.hypot(s.x - A0.x, s.y - A0.y) > 400 && Math.hypot(s.x - A0.x, s.y - A0.y) < 900
          );
          if (far.length) {
            const f = pick(far);
            sn.x = f.x;
            sn.y = f.y;
          }
          d.snT = null;
        }
      } else if (d.prog >= 5) {
        d.prog = 0;
        d.det = 0;
        d.inst++;
        rmPt(ant);
        sfxBoard();
        ftxt(A0.x, A0.y - 16, '📡 ' + d.inst + '/3', '#7bd88f');
        if (d.inst >= 3) {
          M.stage = 3;
          const g = giverNPC('radio');
          mkPt('studio', g, 'Back to Bebo: go on air', {r: 46});
          toast(_t('Three antennas up! Back to Bebo to go on air.'), 'good');
        } else toast(_t('Antenna up: {0} of 3.', d.inst), 'good');
      }
    } else {
      d.prog = Math.max(0, d.prog - dt * 2);
      d.det = Math.max(0, d.det - 15 * dt);
    }
  }
  if (M.id === 'photo') {
    if (!me.pax.some(p => p.photo)) return failMission('You lost the photographer.');
    const k = d.shots.length;
    if (k >= 6) return;
    const sc = d.scenes[k];
    if (!S.foot && Math.hypot(me.x - sc.x, me.y - sc.y) < 48 && sp < 40) {
      d.hold += dt;
      if (d.hold >= 1.2) {
        const diff = Math.abs(wrapA(me.a - d.ang[k]));
        let st = diff < 0.28 ? 3 : diff < 0.7 ? 2 : 1;
        if (d.bump) st = Math.max(1, st - 1);
        d.bump = 0;
        d.hold = 0;
        d.shots.push(st);
        flash();
        sfxShutter();
        ftxt(me.x, me.y - 18, '📷 ' + '★'.repeat(st) + '☆'.repeat(3 - st), st === 3 ? '#ffd166' : '#fff');
        rmPt(S.mpts.find(p => p.kind === 'scene'));
        if (d.shots.length >= 6) {
          const stars = d.shots.reduce((a, b) => a + b, 0);
          completeMission(stars * 10);
        } else {
          const n = d.scenes[d.shots.length];
          mkPt('scene', n, 'Scene ' + (d.shots.length + 1) + ': ' + n.name, {r: 48, i: d.shots.length});
          toast(_t('Next scene: {0}.', n.name), 'good');
        }
      }
    } else d.hold = Math.max(0, d.hold - dt);
  }
}
/**
 * The status lines of the three missions for the HUD panel. @param {object} M S.mission. @param {string[]} l Lines to add to.
 */
function missionLines2(M, l) {
  const d = M.d;
  if (M.id === 'balsero') {
    if (!M.stage) l.push(_t('Go to the family marker. They leave after dark (from 21:00).'));
    else {
      l.push(_t('Take them to the beach cove, stop and wait 3 s. Hide from the beam.'));
      l.push(_t('Spotted: {0}', bar(d.det, '#ff4d6d')));
      if (d.un > 0) l.push(_t('Unloading: {0}', bar((d.un / 3) * 100, '#7bd88f')));
    }
  } else if (M.id === 'radio') {
    l.push(_t('Antennas: {0}/3 · time {1}s', d.inst, Math.ceil(d.tl)));
    if (M.stage === 3) l.push(_t('Back to Bebo to go on air.'));
    else {
      l.push(_t('Installing: {0}', bar((d.prog / 5) * 100, '#33e0ff')));
      l.push(_t('Informer sees you: {0}', bar(d.det, '#ff4d6d')));
    }
  } else if (M.id === 'photo') {
    const k = d.shots.length;
    l.push(_t('Scene {0} of 6: {1}', Math.min(k + 1, 6), k < 6 ? d.scenes[k].name : ''));
    if (k < 6) l.push(_t('Point the car {0} · slow inside the ring', ARROWS[Math.round(d.ang[k] / (Math.PI / 4)) % 8]));
    l.push(_t('Stars: {0}', d.shots.map(s => '★'.repeat(s)).join(' ') || '–'));
  }
}
/** A short white flash, like a camera. */
function flash() {
  if (typeof document === 'undefined') return;
  let el = document.getElementById('camflash');
  if (!el) {
    el = document.createElement('div');
    el.id = 'camflash';
    el.style.cssText =
      'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:5;transition:opacity .35s';
    document.body.appendChild(el);
  }
  el.style.transition = 'none';
  el.style.opacity = '0.8';
  requestAnimationFrame(() => {
    el.style.transition = 'opacity .35s';
    el.style.opacity = '0';
  });
}
/** The click of a camera shutter. */
function sfxShutter() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  nz(t, 0.03, 3500, 1, 0.16, 'highpass', AU.master);
  nz(t + 0.07, 0.04, 2500, 1, 0.12, 'highpass', AU.master);
}
/**
 * Draws what these missions add to the world: the patrol boat and its beam, the arrow in the photo ring, the progress above an antenna.
 * Drawn after the props and before the lighting. Uses: ctx, CX, CY, VW, VH, S.mission.
 */
function drawMission2() {
  const M = S.mission;
  if (!M) return;
  const d = M.d;
  if (M.id === 'balsero' && d.boat) {
    const b = d.boat,
      sx = Math.round(b.x - CX),
      sy = Math.round(b.y - CY);
    const a = b.b0 + M.t * BEAM_SPEED;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, BEAM_RANGE, a - BEAM_HALF, a + BEAM_HALF);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7d8a94';
    ctx.fillRect(-14, -5, 28, 10);
    ctx.fillStyle = '#b9c4cc';
    ctx.fillRect(-5, -4, 10, 8);
    ctx.fillStyle = Math.floor(S.anim * 2) % 2 ? '#ff4d4d' : '#552222';
    ctx.fillRect(10, -2, 3, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(Math.round(Math.cos(a) * 6) - 1, Math.round(Math.sin(a) * 6) - 1, 3, 3);
    ctx.restore();
  }
  if (M.id === 'photo' && d.shots.length < 6) {
    const k = d.shots.length,
      sc = d.scenes[k],
      sx = Math.round(sc.x - CX),
      sy = Math.round(sc.y - CY),
      a = d.ang[k];
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.strokeStyle = 'rgba(255,230,150,.9)';
    ctx.fillStyle = 'rgba(255,230,150,.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(26, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.lineTo(22, -7);
    ctx.lineTo(22, 7);
    ctx.fill();
    ctx.restore();
    if (d.hold > 0) {
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.fillRect(sx - 20, sy + 30, Math.round((d.hold / 1.2) * 40), 3);
    }
  }
  if (M.id === 'radio' && d.prog > 0) {
    const A0 = ACT();
    ctx.fillStyle = '#000';
    ctx.fillRect(Math.round(A0.x - CX) - 21, Math.round(A0.y - CY) - 24, 42, 6);
    ctx.fillStyle = '#33e0ff';
    ctx.fillRect(Math.round(A0.x - CX) - 20, Math.round(A0.y - CY) - 23, Math.round((d.prog / 5) * 40), 4);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(Math.round(A0.x - CX) - 20, Math.round(A0.y - CY) - 20, Math.round((d.det / 100) * 40), 1);
  }
  if (M.id === 'radio' && d.sn && Math.floor(S.anim * 2) % 2) {
    ctx.font = '8px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText('🕶', Math.round(d.sn.x - CX) - 4, Math.round(d.sn.y - CY) - 14);
  }
}
/**
 * The searchlight of the patrol boat in the night light map.
 * @param {CanvasRenderingContext2D} g The light map context. @param {number} a Night strength 0..1.
 */
function missionLightMap(g, a) {
  const M = S.mission;
  if (!M || M.id !== 'balsero' || !M.d.boat) return;
  const b = M.d.boat,
    ang = b.b0 + M.t * BEAM_SPEED;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = a * 0.9;
  g.save();
  g.translate(Math.round(b.x - CX), Math.round(b.y - CY));
  g.rotate(ang);
  g.drawImage(headCone(), 0, -BEAM_RANGE * BEAM_HALF * 1.05, BEAM_RANGE, BEAM_RANGE * BEAM_HALF * 2.1);
  g.restore();
  g.globalAlpha = 1;
}
