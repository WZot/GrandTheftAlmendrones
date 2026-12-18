// More radio: the music of the extra stations (latin jazz, rock, cha-cha-chá, a Soviet march), Radio Macuto's gossip bulletins,
// the car horn and the rubber duck's squeak. The station list itself is STATIONS in 21-audio.js; playStep there hands the
// kinds listed in MORE_KINDS to playMore. Uses: AU, tone, nz, STATIONS, S, bulletin, toast, rand, pick, clamp, me.
/* ==================== extra stations ==================== */
// Station kinds that playMore plays (the older kinds are handled in 21-audio.js).
const MORE_KINDS = ['jazz', 'rock', 'cha', 'sov'];
/**
 * Plays one step (an eighth note) of the extra stations. Jazz: ride cymbal, walking bass, piano stabs and a sparse melody.
 * Rock: kick and snare, hi-hat, distorted power chords and a lead. Cha-cha-chá: cowbell, guiro and the "cha cha chá" stabs.
 * Soviet march: oom-pah bass and chords with an accordion-like melody.
 * @param {Object} st Station from STATIONS (needs kind, ch, sc). @param {number} n Step counter (8 steps per bar).
 * @param {number} t Audio-clock start time. Uses: AU.
 */
function playMore(st, n, t) {
  const bar = Math.floor(n / 8) % 4,
    s = n % 8,
    ch = st.ch[bar],
    root = ch[0],
    tri = ch[1],
    f = x => root * Math.pow(2, x / 12),
    ph = PHR[(bar + Math.floor(n / 16)) % 4][s];
  if (st.kind === 'jazz') {
    // walking bass on the quarter notes: root, third, fifth, then a step toward the next chord
    if (s % 2 === 0) tone(f([0, tri[1], tri[2], 11][(s / 2) % 4] - 12), t, 0.3, 'sine', 0.42, 500);
    if ([0, 3, 4, 6, 7].includes(s)) nz(t, 0.09, 7500, 1, s === 0 ? 0.07 : 0.045, 'highpass', AU.rin);
    if (s === 3 || s === 6) tri.forEach(x => tone(f(x) * 2, t, 0.22, 'triangle', 0.06, 2200));
    if (s === 0 && bar % 2 === 0) nz(t, 0.05, 220, 1.5, 0.08, 'lowpass', AU.rin);
    if (ph >= 0 && (bar + s) % 3 !== 1) tone(st.sc[ph], t, 0.4, 'sine', 0.085, 2600);
  } else if (st.kind === 'rock') {
    if (s === 0 || s === 4 || (s === 6 && bar % 2)) {
      tone(66, t, 0.16, 'sine', 0.55, 220);
      nz(t, 0.02, 100, 1, 0.2, 'lowpass', AU.rin);
    }
    if (s === 2 || s === 6) {
      nz(t, 0.14, 1900, 0.8, 0.28, 'bandpass', AU.rin);
      tone(190, t, 0.1, 'triangle', 0.22, 1200);
    }
    nz(t, 0.025, 8000, 1, s % 2 ? 0.045 : 0.09, 'highpass', AU.rin);
    if ([0, 3, 4, 6].includes(s)) {
      tone(root, t, 0.3, 'sawtooth', 0.085, 900);
      tone(root * 1.5, t, 0.3, 'sawtooth', 0.07, 1000);
      tone(root * 2, t, 0.3, 'sawtooth', 0.05, 1100);
    }
    if (ph >= 0 && bar % 2) tone(st.sc[ph], t, 0.22, 'sawtooth', 0.045, 2200);
  } else if (st.kind === 'cha') {
    if (s === 0 || s === 4) tone(root * 0.5, t, 0.35, 'sine', 0.45, 350);
    if (s % 2 === 0) tone(820, t, 0.07, 'square', 0.05, 2400);
    nz(t, 0.025, 5200, 2, s % 2 ? 0.07 : 0.035, 'bandpass', AU.rin);
    if (s >= 5) tri.forEach(x => tone(f(x) * 2, t, 0.1, 'triangle', 0.07, 2600));
    if (s === 2) nz(t, 0.05, 1200, 1.5, 0.12, 'bandpass', AU.rin);
    if (ph >= 0 && s < 5) tone(st.sc[ph], t, 0.28, 'sine', 0.08, 3200);
  } else {
    // sov: oom-pah march with an accordion (two slightly detuned saws)
    if (s === 0 || s === 4) tone(s === 0 ? root * 0.5 : root * 0.75, t, 0.26, 'sawtooth', 0.12, 420);
    if (s === 2 || s === 6) tri.forEach(x => tone(f(x) * 2, t, 0.14, 'sawtooth', 0.04, 1800));
    if (s % 2) tone(f(tri[(s >> 1) % tri.length]) * 4, t, 0.1, 'triangle', 0.045, 3200);
    if (ph >= 0) {
      tone(st.sc[ph], t, 0.3, 'sawtooth', 0.05, 2200);
      tone(st.sc[ph] * 1.007, t, 0.3, 'sawtooth', 0.04, 2200);
    }
    if (s === 4) nz(t, 0.05, 1800, 1, 0.1, 'bandpass', AU.rin);
  }
}
/* ==================== radio macuto ==================== */
// Gossip read out on Radio Macuto as [Spanish, English]. Some of them hint at the secrets of the game.
const MACUTO = [
  [
    'Radio Macuto informa: Yaneisy vio a un cerdo con sombrero en el Malecón.',
    'Radio Macuto reports: Yaneisy saw a pig wearing a hat on the Malecón.'
  ],
  [
    'Me contaron que hay algo enterrado en el Bosque de la Habana, al fondo, cerca de un cartel que nadie debería leer.',
    'I was told something is buried in the Bosque de la Habana, far in the back, near a sign nobody should read.'
  ],
  [
    'Dicen que un pato de goma da suerte. Se despierta si tocas la bocina diez veces seguidas.',
    'They say a rubber duck brings luck. It wakes up if you honk ten times in a row.'
  ],
  [
    'Un loco me cantó en la esquina: arriba, arriba, abajo, abajo, izquierda, derecha, izquierda, derecha, be, a. No sé qué significa.',
    'A madman sang to me on the corner: up, up, down, down, left, right, left, right, B, A. I do not know what it means.'
  ],
  [
    'Vieron un tiburón cerca de la playa. O era el primo de Chicho con una aleta de cartón.',
    'A shark was seen near the beach. Or it was Chicho’s cousin with a cardboard fin.'
  ],
  [
    'Hoy el camión ruso de la esquina se cayó a pedazos, pero sigue andando. Así es esto.',
    'The Russian truck on the corner fell apart today, but it keeps running. That is how it goes.'
  ],
  [
    'El caballo del coche de turistas se negó a pasar por el semáforo. Dice que no confía en el verde.',
    'The tourist carriage horse refused to cross the traffic light. It says it does not trust the green.'
  ],
  [
    'Esta emisora se hace desde un sótano en el norte, con mucho café y poca señal. No pregunten más.',
    'This station is made from a basement in the far north, with plenty of coffee and little signal. Ask no more.'
  ],
  [
    'Si ves un carro rosado con corazones, no es una ilusión: es el carro del amor, y los turistas pagan extra.',
    'If you see a pink car with hearts, it is no illusion: it is the love wagon, and tourists tip extra.'
  ],
  [
    'Un delfín saltó delante de un turista y le robó el sombrero. El turista dice que fue un tiburón.',
    'A dolphin jumped in front of a tourist and stole his hat. The tourist says it was a shark.'
  ],
  [
    'Ojo con el desguace: pagan menos si el carro todavía está caliente. Esperen a que se enfríe.',
    'Careful at the scrapyard: they pay less while the car is still hot. Wait until it cools down.'
  ],
  [
    'Mi vecina dice que su gallina vale más que mi almendrón. Tiene razón, pero no se lo digan.',
    'My neighbour says her chicken is worth more than my almendrón. She is right, but do not tell her.'
  ]
];
// Seconds until the next Radio Macuto bulletin, and the index of the last one read (so it does not repeat at once).
let macutoT = 8,
  macutoLast = -1;
/**
 * While Radio Macuto is tuned in, reads one gossip bulletin every 24 to 40 seconds (ticker line plus speech).
 * @param {number} dt Seconds. Uses/changes: macutoT, macutoLast, S.station; calls bulletin (19-heat.js).
 */
function updateMacuto(dt) {
  const st = STATIONS[S.station];
  if (!st || !st.talk) {
    macutoT = Math.max(macutoT, 6);
    return;
  }
  macutoT -= dt;
  if (macutoT > 0) return;
  macutoT = rand(24, 40);
  let i;
  do i = Math.floor(Math.random() * MACUTO.length);
  while (i === macutoLast && MACUTO.length > 1);
  macutoLast = i;
  bulletin(MACUTO[i][0], MACUTO[i][1], true);
}
/* ==================== horn and duck ==================== */
// Horn note pairs in Hz (a minor third or fourth apart, like a real two-tone car horn), and a higher pair for a motorcycle.
const HORNS = [
  [392, 494],
  [349, 440],
  [415, 523],
  [370, 466]
];
/**
 * Plays a car horn: two sawtooth reeds a few cents apart that start slightly sharp and settle, held at full volume with a
 * short release, through a nasal peak around 1 kHz. Much more "honk" than a plucked beep.
 * @param {number} t Start time on the audio clock. @param {number} d Duration in seconds. @param {number} vol Peak gain.
 * @param {number[]} pair Two frequencies in Hz. Uses: AU.
 */
function hornBlast(t, d, vol, pair) {
  const c = AU.ctx,
    g = c.createGain(),
    pk = c.createBiquadFilter(),
    lp = c.createBiquadFilter();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.018);
  g.gain.setValueAtTime(vol, t + d - 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  pk.type = 'peaking';
  pk.frequency.value = 1050;
  pk.gain.value = 10;
  pk.Q.value = 1.1;
  lp.type = 'lowpass';
  lp.frequency.value = 2400;
  pk.connect(lp);
  lp.connect(g);
  g.connect(AU.master);
  pair.forEach(f => {
    [0.996, 1.004].forEach(det => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * det * 1.07, t);
      o.frequency.exponentialRampToValueAtTime(f * det, t + 0.06);
      o.connect(pk);
      o.start(t);
      o.stop(t + d + 0.05);
    });
  });
  nz(t, 0.05, 900, 1, vol * 0.8, 'bandpass', AU.master);
}
/**
 * A horse's whinny, the "horn" of a carriage: a buzzy voice that jumps up, wavers with a fast vibrato while it falls away,
 * shaped by a vowel-like band-pass filter, with a little breath noise on top.
 * @param {number} t Start time on the audio clock. @param {number} vol Peak volume. Uses: AU, nz.
 */
function sfxNeigh(t, vol) {
  const c = AU.ctx,
    o = c.createOscillator(),
    lfo = c.createOscillator(),
    lg = c.createGain(),
    f = c.createBiquadFilter(),
    g = c.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(420, t);
  o.frequency.exponentialRampToValueAtTime(980, t + 0.14);
  o.frequency.setValueAtTime(940, t + 0.2);
  o.frequency.exponentialRampToValueAtTime(330, t + 0.85);
  lfo.frequency.value = 17;
  lg.gain.setValueAtTime(0, t);
  lg.gain.linearRampToValueAtTime(55, t + 0.3);
  lfo.connect(lg);
  lg.connect(o.frequency);
  f.type = 'bandpass';
  f.Q.value = 2.2;
  f.frequency.setValueAtTime(900, t);
  f.frequency.exponentialRampToValueAtTime(1500, t + 0.15);
  f.frequency.exponentialRampToValueAtTime(700, t + 0.85);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol * 2.2, t + 0.06);
  g.gain.setValueAtTime(vol * 2, t + 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(f);
  f.connect(g);
  g.connect(AU.master);
  o.start(t);
  lfo.start(t);
  o.stop(t + 0.95);
  lfo.stop(t + 0.95);
  nz(t, 0.25, 2400, 1.2, vol * 0.9, 'bandpass', AU.master);
}
/**
 * The love wagon's horn: a little music-box run of five notes.
 * @param {number} t Start time on the audio clock. @param {number} vol Peak volume. Uses: AU.
 */
function sfxChime(t, vol) {
  const c = AU.ctx;
  [784, 988, 1175, 1319, 1568].forEach((f, i) => {
    const o = c.createOscillator(),
      g = c.createGain(),
      s = t + i * 0.09;
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(vol * 2.2, s + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.45);
    o.connect(g);
    g.connect(AU.master);
    o.start(s);
    o.stop(s + 0.5);
  });
}
/**
 * The car horn. A car gets a two-tone honk (a different pair per car), a motorcycle a higher "meep", and the volume fades with
 * distance when the source position is given.
 * @param {number} [v] Volume factor, default 1. @param {number} [x] Source world x; the volume falls off over 500 px.
 * @param {string} [t] Model code of the honking vehicle (the motorcycle's higher horn; a horse carriage whinnies instead). Uses: AU, me.
 */
function sfxHonk(v, x, t) {
  if (!A()) return;
  const now = AU.ctx.currentTime;
  let vol = 0.075 * (v || 1);
  if (x !== undefined) vol *= clamp(1 - Math.abs(x - me.x) / 500, 0.1, 1);
  if (t === 'love') {
    sfxChime(now, vol);
    return;
  }
  if (t === 'cart') {
    sfxNeigh(now, vol * 1.6);
    return;
  }
  if (x === undefined && !t && specialHorn(now, vol)) return;
  const moto = t === 'moto' || t === 'ural';
  hornBlast(
    now,
    moto ? 0.16 : x === undefined ? 0.34 : 0.28,
    vol,
    moto ? [740, 880] : x === undefined ? HORNS[0] : pick(HORNS)
  );
}
/**
 * The rubber duck's squeak: a short rising chirp, twice.
 * Uses: AU, tone.
 */
function sfxSqueak() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  [0, 0.13].forEach((o, i) => {
    const c = AU.ctx,
      osc = c.createOscillator(),
      g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880 + i * 120, t + o);
    osc.frequency.exponentialRampToValueAtTime(2100 + i * 200, t + o + 0.07);
    osc.frequency.exponentialRampToValueAtTime(1500, t + o + 0.1);
    g.gain.setValueAtTime(0.0001, t + o);
    g.gain.exponentialRampToValueAtTime(0.14, t + o + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o + 0.11);
    osc.connect(g);
    g.connect(AU.master);
    osc.start(t + o);
    osc.stop(t + o + 0.13);
  });
}
// Honks in a row (each less than 1.4 s after the one before) and the time of the last one, for the rubber duck easter egg.
let honkRun = 0,
  honkAt = -99;
/**
 * Called for every honk of the player's horn. Ten honks in a row put a rubber duck on the dashboard for good (S.duck);
 * from then on every honk also squeaks.
 * Uses/changes: honkRun, honkAt, S.duck, S.anim.
 */
function honkStreak() {
  honkRun = S.anim - honkAt < 1.4 ? honkRun + 1 : 1;
  honkAt = S.anim;
  if (S.duck) {
    sfxSqueak();
    return;
  }
  if (honkRun >= 10) {
    S.duck = 1;
    sfxSqueak();
    toast(_t('A rubber duck appears on your dashboard. It squeaks whenever you honk.'), 'good');
    achieve(_t('Squeak squeak!'), _t('Ten honks in a row: a rubber duck joins the ride.'));
  }
}
/**
 * Draws the rubber duck on the dashboard of the player's car (in the car's rotated drawing space, facing the front).
 * Uses: ctx.
 */
function drawDuck() {
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(1, -1, 3, 3);
  ctx.fillRect(3, -1, 2, 2);
  ctx.fillStyle = '#ff8c1a';
  ctx.fillRect(5, 0, 1, 1);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(4, -1, 1, 1);
}
