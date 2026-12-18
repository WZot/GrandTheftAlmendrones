// Horns and exhaust pipes: bought at Chicho's garage (30-garage.js calls garageSoundRows and garageSoundBuy). A horn changes what
// the H key sounds like and what passers-by shout; an exhaust pipe changes the engine sound (engAudio in 21-audio.js reads EXHAUST).
// Called by: sfxHonk (21a-radio.js) for the horn sound, the H key handler (34-input.js) for hornReact and hornText, engAudio for EXHAUST
// and exhaustPops, shopRows/buy (30-garage.js). State: S.horn, S.horns, S.exh, S.exhs (saved in 28-save.js).
// Depends on: AU, A, tone, nz, S, me, peds, ftxt, toast, sfxCash, VL (26d-vendors.js).

// The horns. n = [English, Spanish] name, d = [English, Spanish] description, p = price, txt = text over the car,
// say = what passers-by shout, len = seconds the sound lasts (a new press waits until it is over).
const HORN_DEFS = {
  std: {n: ['Standard horn', 'Bocina normal'], d: ['Two honest notes. Nothing to be ashamed of.', 'Dos notas honestas. Nada de qué avergonzarse.'], p: 0, txt: '¡PIII PIII!', len: 0, say: []},
  cuca: {
    n: ['La Cucaracha', 'La Cucaracha'],
    d: ['The first bars of the song, on every press.', 'Los primeros compases de la canción, en cada toque.'],
    p: 90,
    txt: '¡LA CUCARACHA!',
    len: 1.5,
    say: ['¡Ja, ja! ¡Qué bocina más buena!', '¡Cántala otra vez, chofer!', '¡La cucaracha, la cucaracha!', '¡Esa sí que es música!']
  },
  ship: {
    n: ['Ship horn', 'Sirena de barco'],
    d: ['A deep blast from the harbour. Everybody looks up.', 'Un bramido del puerto. Todo el mundo mira.'],
    p: 120,
    txt: '¡BUUUUM!',
    len: 1.4,
    say: ['¡Coño, que viene el barco!', '¡Ay, mi madre, qué susto!', '¿Hay un transatlántico en la calle?', '¡Eso es del puerto, compadre!']
  },
  rooster: {
    n: ['Rooster', 'El gallo'],
    d: ['Cock-a-doodle-doo, every time. Good morning at any hour.', 'Kikirikí en cada toque. Buenos días a cualquier hora.'],
    p: 80,
    txt: '¡KIKIRIKÍ!',
    len: 1.2,
    say: ['¡Todavía no amaneció, gallo!', '¡Ese gallo está en el carro!', '¡Que alguien le dé maíz a ese taxi!', '¡Kikirikí, mi hermano!']
  },
  moo: {
    n: ['The cow', 'La vaca'],
    d: ['A long, sad moo. The cows in the countryside are proud.', 'Un mugido largo y triste. Las vacas del campo se sienten orgullosas.'],
    p: 70,
    txt: '¡MUUUU!',
    len: 1.2,
    say: ['¿Una vaca en La Habana? ¡Esa sí que no la vi!', '¡Mu! ¡Mu! ¡Mu!', '¡Cuidado, que viene el ganado!', '¡Eso es leche gratis, compay!']
  },
  air: {
    n: ['Truck air horn', 'Corneta de camión'],
    d: ['Four notes of pure bully. Pedestrians jump.', 'Cuatro notas de puro abuso. Los peatones saltan.'],
    p: 140,
    txt: '¡¡PAAAAA!!',
    len: 1.0,
    say: ['¡Ay! ¡Casi me muero!', '¿Quién se cree, un camión?', '¡Baja esa corneta, asere!', '¡Mi corazón, compadre!']
  },
  trumpet: {
    n: ['Jazz trumpet', 'Trompeta de son'],
    d: ['Ta-ta-TAAA! A little brass from the dance hall.', '¡Ta-ta-TAAA! Un poquito de metal del salón de baile.'],
    p: 110,
    txt: '¡TA-TA-TAAA!',
    len: 1.0,
    say: ['¡Eso es son, mi hermano!', '¡Suena como Chappottín!', '¡Que siga la fiesta!', '¡Dale, trompeta!']
  }
};
// The exhaust pipes. n, d, p as for the horns. lp = brightness of the engine sound, dep = depth of the rumble, vol = loudness,
// lf = speed of the rumble, pops = number of crackles when the throttle is released at high revs.
const EXHAUST = {
  std: {n: ['Stock exhaust', 'Escape normal'], d: ['It still has a muffler. Mostly.', 'Todavía tiene silenciador. Más o menos.'], p: 0, lp: 1, dep: 1, vol: 1, lf: 1, pops: 0},
  rusty: {
    n: ['Rusty can', 'Lata oxidada'],
    d: ['A tin can for a tailpipe. Rattles and roars.', 'Una lata de escape. Traquetea y ruge.'],
    p: 45,
    lp: 1.35,
    dep: 1.6,
    vol: 1.25,
    lf: 1.5,
    pops: 0
  },
  sport: {
    n: ['Sport pipe', 'Tubo deportivo'],
    d: ['A growl, and crackles when you lift off the gas.', 'Un gruñido, y chasquidos al soltar el acelerador.'],
    p: 160,
    lp: 1.3,
    dep: 0.9,
    vol: 1.2,
    lf: 0.9,
    pops: 3
  },
  chrome: {
    n: ['Chrome burble', 'Cromado grave'],
    d: ['Deep and smooth, like a big American cruiser.', 'Grave y suave, como un crucero americano.'],
    p: 220,
    lp: 0.78,
    dep: 1.25,
    vol: 1.15,
    lf: 0.7,
    pops: 1
  },
  whisper: {
    n: ['Whisper muffler', 'Silenciador susurro'],
    d: ['Nearly silent. The neighbours thank you.', 'Casi mudo. Los vecinos te lo agradecen.'],
    p: 90,
    lp: 0.6,
    dep: 0.5,
    vol: 0.4,
    lf: 1,
    pops: 0
  }
};
/**
 * Plays one of the special horns.
 * @param {string} id Key of HORN_DEFS. @param {number} t Start time in audio seconds. @param {number} vol Volume factor.
 * Uses: AU, tone, nz.
 */
function hornSound(id, t, vol) {
  const c = AU.ctx,
    v = vol * 1.5;
  // a glide: a sawtooth that slides from f1 to f2 through a band-pass filter at fc
  const glide = (t0, f1, f2, d, g, fc, vib) => {
    const o = c.createOscillator(),
      f = c.createBiquadFilter(),
      gn = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f1, t0);
    o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    if (vib) {
      const l = c.createOscillator(),
        lg = c.createGain();
      l.frequency.value = 6;
      lg.gain.value = f1 * 0.04;
      l.connect(lg);
      lg.connect(o.frequency);
      l.start(t0);
      l.stop(t0 + d + 0.05);
    }
    f.type = 'bandpass';
    f.frequency.setValueAtTime(fc, t0);
    f.frequency.exponentialRampToValueAtTime(fc * 0.7, t0 + d);
    f.Q.value = 1.4;
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(g, t0 + 0.03);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(f);
    f.connect(gn);
    gn.connect(AU.master);
    o.start(t0);
    o.stop(t0 + d + 0.05);
  };
  if (id === 'cuca') {
    // La cu-ca-ra-cha, la cu-ca-ra-cha: C C C F A, twice
    const seq = [[262, 0], [262, 0.14], [262, 0.28], [349, 0.42], [440, 0.7], [262, 0.98], [262, 1.12], [262, 1.26], [349, 1.4], [440, 1.68]];
    seq.forEach(([f, o], i) => tone(f, t + o, i % 5 === 4 ? 0.34 : 0.11, 'square', v * 0.55, 2200, AU.master));
  } else if (id === 'ship') {
    [98, 123.5, 147].forEach(f => tone(f, t, 1.4, 'sawtooth', v * 0.8, 700, AU.master));
  } else if (id === 'rooster') {
    glide(t, 600, 950, 0.14, v * 0.5, 1500);
    glide(t + 0.17, 950, 700, 0.12, v * 0.5, 1500);
    glide(t + 0.32, 700, 1150, 0.16, v * 0.5, 1700);
    glide(t + 0.52, 1100, 520, 0.6, v * 0.55, 1500, true);
  } else if (id === 'moo') {
    glide(t, 150, 108, 1.1, v * 0.9, 520, true);
    glide(t, 300, 216, 1.1, v * 0.25, 900, true);
  } else if (id === 'air') {
    [311, 370, 466, 554].forEach(f => tone(f, t, 0.95, 'square', v * 0.38, 1900, AU.master));
    nz(t, 0.18, 1500, 0.5, v * 0.2, 'bandpass');
  } else if (id === 'trumpet') {
    [[392, 0, 0.13], [392, 0.16, 0.13], [523, 0.32, 0.6]].forEach(([f, o, d]) => {
      tone(f, t + o, d, 'sawtooth', v * 0.55, 2400, AU.master);
      tone(f * 2, t + o, d, 'square', v * 0.12, 2800, AU.master);
    });
  }
}
/**
 * Plays the player's special horn if one is set and nothing is playing yet.
 * @param {number} now Audio time. @param {number} vol Volume factor.
 * @returns {boolean} True if the special horn took the honk (a press during the sound is swallowed too).
 * Uses/changes: AU.hornUntil, S.horn.
 */
function specialHorn(now, vol) {
  const d = HORN_DEFS[S.horn];
  if (!d || !d.len) return false;
  if (now < (AU.hornUntil || 0)) return true;
  AU.hornUntil = now + d.len;
  hornSound(S.horn, now, vol);
  return true;
}
/** @returns {string} The text that floats over the car when the horn is pressed. */
function hornText() {
  const d = HORN_DEFS[S.horn];
  return d ? d.txt : '¡PIII PIII!';
}
/**
 * A pedestrian near the car shouts something about the special horn (at most once every 2.5 s).
 * Uses/changes: S.hornSayT, peds; reads S.horn, me, S.anim.
 */
function hornReact() {
  const d = HORN_DEFS[S.horn];
  if (!d || !d.say.length || S.anim < (S.hornSayT || 0)) return;
  const near = peds.filter(p => p.st !== 'dead' && Math.hypot(p.x - me.x, p.y - me.y) < 140);
  if (!near.length) return;
  const p = pick(near);
  S.hornSayT = S.anim + 2.5;
  ftxt(p.x, p.y - 14, pick(d.say), '#fff');
}
/**
 * Crackles from the exhaust when the throttle is released at high revs (sport pipe and chrome).
 * @param {number} rpm Estimated revs 0 to 1. @param {number} thr Throttle. @param {number} t Audio time.
 * Uses/changes: AU.thr0, AU.popT; reads S.exh.
 */
function exhaustPops(rpm, thr, t) {
  const ex = EXHAUST[S.exh] || EXHAUST.std,
    lift = (AU.thr0 || 0) > 0.5 && thr < 0.15 && rpm > 0.45;
  AU.thr0 = thr;
  if (!ex.pops || !lift || t < (AU.popT || 0) || !A()) return;
  AU.popT = t + 0.6;
  for (let i = 0; i < ex.pops; i++) {
    const o = t + i * (0.07 + Math.random() * 0.09);
    nz(o, 0.06, 700 + Math.random() * 500, 0.7, 0.3, 'highpass');
    tone(95 + Math.random() * 40, o, 0.06, 'square', 0.1, 700, AU.master);
  }
}
/**
 * Adds the horn and exhaust rows to the garage shop (under the engine and parts).
 * @param {function} row The row function of shopRows. @param {Object[]} rows The row list (section headers are pushed on it).
 * Uses: S.horn, S.horns, S.exh, S.exhs, S.money, me.stolen.
 */
function garageSoundRows(row, rows) {
  if (me.stolen) return;
  const L = i => (LANG === 'es' ? 1 : 0);
  rows.push({sec: VL('Bocinas', 'Horns')});
  Object.keys(HORN_DEFS).forEach(k => {
    const d = HORN_DEFS[k],
      own = S.horns[k];
    row(
      'horn_' + k,
      d.n[L()],
      d.d[L()],
      d.p,
      own ? (S.horn === k ? 'EQUIPPED' : 'Equip') : '$' + d.p,
      S.horn === k || (!own && S.money < d.p)
    );
  });
  rows.push({sec: VL('Tubo de escape (cambia el sonido del motor)', 'Exhaust (changes the engine sound)')});
  Object.keys(EXHAUST).forEach(k => {
    const d = EXHAUST[k],
      own = S.exhs[k];
    row(
      'exh_' + k,
      d.n[L()],
      d.d[L()],
      d.p,
      own ? (S.exh === k ? 'EQUIPPED' : 'Equip') : '$' + d.p,
      S.exh === k || (!own && S.money < d.p)
    );
  });
}
/**
 * Buys or equips a horn or an exhaust pipe from the garage.
 * @param {string} id Row id: horn_<key> or exh_<key>. @returns {boolean} True if the id was one of these.
 * Uses/changes: S.money, S.horn, S.horns, S.exh, S.exhs; plays a sample of the horn.
 */
function garageSoundBuy(id) {
  const horn = id.startsWith('horn_'),
    exh = id.startsWith('exh_');
  if (!horn && !exh) return false;
  const k = id.slice(horn ? 5 : 4),
    d = horn ? HORN_DEFS[k] : EXHAUST[k],
    owned = horn ? S.horns : S.exhs;
  if (!d) return true;
  if (!owned[k]) {
    if (S.money < d.p) return true;
    S.money -= d.p;
    owned[k] = 1;
  }
  if (horn) {
    S.horn = k;
    if (A() && d.len) hornSound(k, AU.ctx.currentTime + 0.05, 0.075);
  } else S.exh = k;
  return true;
}
