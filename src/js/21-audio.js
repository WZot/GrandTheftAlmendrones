/* ==================== audio ==================== */
// Sound: Web Audio engine, skid and siren loops, sound effects, procedural radio music and speech.
// Depends on: S, me, cars, ENG (engine types), clamp, and the browser Web Audio / speech APIs.
// Called from: 34-input.js and 35-character.js (auInit, setMute, nextStation), 36-main.js (engAudio),
// 15..31 (sfx* effects), 19-heat.js and 27-romance.js (tone, nz, STATIONS, speak users).
// AU: Web Audio state (context, master gain, noise buffer, engine/skid/siren/radio nodes), filled by auInit.
const AU = {ctx: null};
// STATIONS: radio dial, index = S.station (0 is off). bpm: tempo; kind: style (son, salsa, rumba, bolero, news).
// ch: 4-bar chord loop as [root Hz, semitone offsets]; sc: melody notes in Hz. Missing ch/sc fall back to SON_/SAL_ tables.
const STATIONS = [
  {name: '— RADIO OFF —'},
  {name: 'Son del Malecón 91.2', bpm: 92, kind: 'son'},
  {name: 'Salsa Noventa 101.7', bpm: 124, kind: 'salsa'},
  {
    name: 'Timba Loca 104.5',
    bpm: 140,
    kind: 'salsa',
    ch: [
      [110, [0, 3, 7, 10]],
      [87.3, [0, 4, 7]],
      [98, [0, 4, 7, 10]],
      [82.4, [0, 4, 7, 10]]
    ],
    sc: [440, 523.3, 587.3, 659.3, 784]
  },
  {
    name: 'Rumba Callejera 97.3',
    bpm: 106,
    kind: 'rumba',
    ch: [
      [110, [0, 3, 7]],
      [110, [0, 3, 7]],
      [146.8, [0, 3, 7]],
      [164.8, [0, 4, 7]]
    ],
    sc: [440, 523.3, 587.3, 659.3, 784]
  },
  {
    name: 'Bolero de Medianoche 88.5',
    bpm: 68,
    kind: 'bolero',
    ch: [
      [130.8, [0, 4, 7]],
      [110, [0, 3, 7]],
      [146.8, [0, 3, 7]],
      [98, [0, 4, 7, 10]]
    ],
    sc: [523.3, 587.3, 659.3, 784, 880]
  },
  {
    name: 'Nueva Trova 94.9',
    bpm: 84,
    kind: 'bolero',
    ch: [
      [82.4, [0, 3, 7]],
      [65.4, [0, 4, 7]],
      [98, [0, 4, 7]],
      [73.4, [0, 4, 7]]
    ],
    sc: [392, 440, 494, 587, 659]
  },
  {name: 'Noticiero AM 640', kind: 'news'},
  {
    name: 'Radio Macuto 99.9',
    bpm: 100,
    kind: 'son',
    talk: true,
    ch: [
      [123.5, [0, 3, 7]],
      [164.8, [0, 3, 7]],
      [185, [0, 4, 7, 10]],
      [123.5, [0, 3, 7]]
    ],
    sc: [494, 587.3, 659.3, 740, 880]
  },
  {
    name: 'Latin Jazz 92.7',
    bpm: 148,
    kind: 'jazz',
    ch: [
      [130.8, [0, 3, 7, 10]],
      [174.6, [0, 4, 7, 11]],
      [98, [0, 4, 7, 10]],
      [130.8, [0, 3, 7, 10]]
    ],
    sc: [523.3, 622.3, 698.5, 784, 932.3]
  },
  {
    name: 'Rock Habanero 106.9',
    bpm: 128,
    kind: 'rock',
    ch: [
      [82.4, [0, 7, 12]],
      [98, [0, 7, 12]],
      [110, [0, 7, 12]],
      [73.4, [0, 7, 12]]
    ],
    sc: [329.6, 392, 440, 493.9, 587.3]
  },
  {
    name: 'Cha-Cha-Chá Club 93.5',
    bpm: 116,
    kind: 'cha',
    ch: [
      [130.8, [0, 4, 7]],
      [174.6, [0, 4, 7]],
      [98, [0, 4, 7, 10]],
      [130.8, [0, 4, 7]]
    ],
    sc: [523.3, 659.3, 784, 880, 1046.5]
  },
  {
    name: 'Radio Moscú-La Habana 98.2',
    bpm: 112,
    kind: 'sov',
    ch: [
      [110, [0, 3, 7]],
      [110, [0, 3, 7]],
      [164.8, [0, 4, 7]],
      [110, [0, 3, 7]]
    ],
    sc: [440, 493.9, 523.3, 659.3, 880]
  },
  {
    name: 'Mambo Nocturno 96.1',
    bpm: 132,
    kind: 'salsa',
    ch: [
      [73.4, [0, 3, 7, 10]],
      [98, [0, 4, 7, 10]],
      [130.8, [0, 4, 7, 11]],
      [110, [0, 4, 7, 10]]
    ],
    sc: [293.7, 349.2, 440, 523.3, 587.3]
  }
];
// MUTE: sound off; persisted in localStorage key gta_mute.
let MUTE = false;
try {
  MUTE = localStorage.getItem('gta_mute') === '1';
} catch (e) {}
/**
 * Turns all sound on or off, saves the choice, suspends or resumes the audio context, stops speech and updates the mute buttons.
 * @param {boolean} m - true to mute
 * Uses/changes: MUTE, AU.ctx, DOM (.muteBtn, #muteP)
 */
function setMute(m) {
  MUTE = !!m;
  try {
    localStorage.setItem('gta_mute', MUTE ? '1' : '0');
  } catch (e) {}
  try {
    if (AU.ctx) {
      MUTE ? AU.ctx.suspend() : AU.ctx.resume();
    }
    if (MUTE) speechSynthesis.cancel();
  } catch (e) {}
  document.querySelectorAll('.muteBtn').forEach(b => {
    b.textContent = MUTE ? '🔇' : '🔊';
    b.title = MUTE ? 'Sound OFF (X)' : 'Sound ON (X)';
    b.classList.toggle('off', MUTE);
  });
  const p = document.getElementById('muteP');
  if (p) p.textContent = MUTE ? '🔇 Sound: OFF' : '🔊 Sound: ON';
}
/**
 * Creates the audio graph on first call (needs a user gesture, so input handlers call it): master gain, noise buffer, engine, skid, siren and radio chains, and starts the 40 ms radioTick timer. Later calls only resume a suspended context. If Web Audio is unavailable AU.ctx stays null.
 * Uses/changes: AU
 */
function auInit() {
  if (AU.ctx) {
    if (AU.ctx.state === 'suspended' && !MUTE) AU.ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = new AC();
    AU.ctx = c;
    if (MUTE)
      try {
        c.suspend();
      } catch (e) {}
    AU.master = c.createGain();
    AU.master.gain.value = 0.75;
    AU.master.connect(c.destination);
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
      d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = nb;
    // engine: two oscillators (sawtooth + square) through a low-pass filter, with an LFO on the sawtooth level for the idle rumble
    // engine
    const ef = c.createBiquadFilter();
    ef.type = 'lowpass';
    ef.frequency.value = 400;
    const eg = c.createGain();
    eg.gain.value = 0;
    const o1 = c.createOscillator();
    o1.type = 'sawtooth';
    const o2 = c.createOscillator();
    o2.type = 'square';
    const m1 = c.createGain();
    m1.gain.value = 0.55;
    const m2 = c.createGain();
    m2.gain.value = 0.22;
    o1.connect(m1);
    m1.connect(ef);
    o2.connect(m2);
    m2.connect(ef);
    ef.connect(eg);
    eg.connect(AU.master);
    const lfo = c.createOscillator();
    lfo.frequency.value = 12;
    const lg = c.createGain();
    lg.gain.value = 0.4;
    lfo.connect(lg);
    lg.connect(m1.gain);
    o1.start();
    o2.start();
    lfo.start();
    AU.eng = {o1, o2, ef, eg, lfo, lg};
    // The flying DeLorean sounds like a hovercraft, not a helicopter: no chopping rhythm at all, just a steady airy fan roar
    // (low-passed noise whose brightness follows the speed), a low turbine drone and a thin whine. Silent unless S.fly.
    const fn = c.createBufferSource();
    fn.buffer = nb;
    fn.loop = true;
    const ff = c.createBiquadFilter();
    ff.type = 'lowpass';
    ff.frequency.value = 600;
    ff.Q.value = 0.4;
    const fg = c.createGain();
    fg.gain.value = 0;
    fn.connect(ff);
    ff.connect(fg);
    fg.connect(AU.master);
    const h1 = c.createOscillator(),
      h2 = c.createOscillator(),
      hg = c.createGain(),
      wg = c.createGain();
    h1.type = 'sawtooth';
    h2.type = 'sine';
    const hf = c.createBiquadFilter();
    hf.type = 'lowpass';
    hf.frequency.value = 260;
    hg.gain.value = 0;
    wg.gain.value = 0;
    h1.connect(hf);
    hf.connect(hg);
    hg.connect(AU.master);
    h2.connect(wg);
    wg.connect(AU.master);
    fn.start();
    h1.start();
    h2.start();
    AU.flyS = {ff, fg, h1, h2, hg, wg};
    // skid
    const sk = c.createBufferSource();
    sk.buffer = nb;
    sk.loop = true;
    const sf = c.createBiquadFilter();
    sf.type = 'bandpass';
    sf.frequency.value = 1500;
    sf.Q.value = 1.5;
    AU.skid = c.createGain();
    AU.skid.gain.value = 0;
    sk.connect(sf);
    sf.connect(AU.skid);
    AU.skid.connect(AU.master);
    sk.start();
    // siren
    const so = c.createOscillator();
    so.type = 'square';
    so.frequency.value = 700;
    AU.siren = c.createGain();
    AU.siren.gain.value = 0;
    const sl = c.createBiquadFilter();
    sl.type = 'lowpass';
    sl.frequency.value = 1800;
    so.connect(sl);
    sl.connect(AU.siren);
    AU.siren.connect(AU.master);
    so.start();
    AU.so = so; // the ambulance siren: a two-tone "nee-naw" (see engAudio)
    // The police siren: a sawtooth "yelp" whose pitch sweeps up and down continuously, so it sounds nothing like the ambulance.
    const po = c.createOscillator();
    po.type = 'sawtooth';
    po.frequency.value = 800;
    AU.sirenP = c.createGain();
    AU.sirenP.gain.value = 0;
    const pl = c.createBiquadFilter();
    pl.type = 'lowpass';
    pl.frequency.value = 2600;
    po.connect(pl);
    pl.connect(AU.sirenP);
    AU.sirenP.connect(AU.master);
    po.start();
    AU.soP = po;
    // radio chain: high-pass, tanh waveshaper (distortion) and low-pass, with a noise loop for static
    // radio chain
    AU.rin = c.createGain();
    AU.rin.gain.value = 1;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 200;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4800;
    const ws = c.createWaveShaper();
    const cu = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = i / 128 - 1;
      cu[i] = Math.tanh(x * 2.2);
    }
    ws.curve = cu;
    AU.rout = c.createGain();
    AU.rout.gain.value = 0.42;
    AU.rin.connect(hp);
    hp.connect(ws);
    ws.connect(lp);
    lp.connect(AU.rout);
    AU.rout.connect(AU.master);
    const st = c.createBufferSource();
    st.buffer = nb;
    st.loop = true;
    const stf = c.createBiquadFilter();
    stf.type = 'bandpass';
    stf.frequency.value = 2400;
    stf.Q.value = 0.7;
    AU.st = c.createGain();
    AU.st.gain.value = 0;
    st.connect(stf);
    stf.connect(AU.st);
    AU.st.connect(AU.rout);
    st.start();
    setInterval(radioTick, 40);
  } catch (e) {
    AU.ctx = null;
  }
}
/**
 * Schedules one oscillator note with a fast attack and exponential decay.
 * @param {number} f - frequency in Hz
 * @param {number} t - start time on the audio clock (seconds)
 * @param {number} d - duration in seconds
 * @param {string} type - oscillator waveform
 * @param {number} v - peak gain
 * @param {number} [lp] - optional low-pass cutoff in Hz
 * @param {AudioNode} [dest] - output node, default AU.rin (the radio chain)
 * Uses/changes: AU
 */
function tone(f, t, d, type, v, lp, dest) {
  const c = AU.ctx,
    o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  let n = o;
  if (lp) {
    const fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = lp;
    o.connect(fl);
    n = fl;
  }
  n.connect(g);
  g.connect(dest || AU.rin);
  o.start(t);
  o.stop(t + d + 0.05);
}
/**
 * Schedules a burst of filtered noise from the shared noise buffer with exponential decay.
 * @param {number} t - start time (seconds)
 * @param {number} d - duration in seconds
 * @param {number} f - filter frequency in Hz
 * @param {number} q - filter Q
 * @param {number} v - starting gain
 * @param {string} [type] - filter type, default bandpass
 * @param {AudioNode} [dest] - output node, default AU.master
 * Uses/changes: AU
 */
function nz(t, d, f, q, v, type, dest) {
  const c = AU.ctx,
    s = c.createBufferSource();
  s.buffer = AU.noise;
  const fl = c.createBiquadFilter();
  fl.type = type || 'bandpass';
  fl.frequency.value = f;
  fl.Q.value = q || 1;
  const g = c.createGain();
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl);
  fl.connect(g);
  g.connect(dest || AU.master);
  s.start(t, Math.random());
  s.stop(t + d + 0.02);
}
// A(): true when audio exists and is running (not muted, not suspended). Every sfx* function checks it first.
const A = () => AU.ctx && AU.ctx.state === 'running';
/**
 * Collision thud plus noise, louder with impact.
 * @param {number} imp - impact strength (volume scales as imp/110 and imp/150, clamped)
 */
function sfxCrash(imp) {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  nz(t, 0.3, 380, 0.8, clamp(imp / 110, 0.1, 0.8), 'lowpass');
  tone(70, t, 0.2, 'sine', clamp(imp / 150, 0.1, 0.5), null, AU.master);
}
/**
 * Short low thud.
 */
function sfxThud() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(80, t, 0.12, 'sine', 0.25, null, AU.master);
  nz(t, 0.1, 500, 1, 0.15, 'lowpass');
}
/**
 * Short pop (noise burst plus low square blip).
 */
function sfxPop() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  nz(t, 0.09, 900, 0.6, 0.4, 'highpass');
  tone(120, t, 0.07, 'square', 0.12, 900, AU.master);
}
/**
 * Engine stalling sound.
 */
function sfxStall() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  nz(t, 0.5, 300, 0.7, 0.5, 'lowpass');
  tone(90, t, 0.6, 'sawtooth', 0.2, 400, AU.master);
}
/**
 * Engine starting sound (four rising sawtooth notes).
 */
function sfxStart() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  for (let i = 0; i < 4; i++) tone(60 + i * 14, t + i * 0.07, 0.1, 'sawtooth', 0.2, 500, AU.master);
}
/**
 * Single starter-crank tick.
 */
function sfxCrank() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(160, t, 0.08, 'sawtooth', 0.16, 500, AU.master);
  nz(t, 0.06, 700, 1, 0.2, 'bandpass');
}
/**
 * Two-note rising chime for boarding, stealing and map waypoints.
 */
function sfxBoard() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(523, t, 0.09, 'triangle', 0.12, null, AU.master);
  tone(784, t + 0.08, 0.12, 'triangle', 0.12, null, AU.master);
}
/**
 * Two-note coin sound for money events.
 */
function sfxCash() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(1175, t, 0.08, 'square', 0.06, 3000, AU.master);
  tone(1568, t + 0.07, 0.18, 'square', 0.06, 3000, AU.master);
}
/**
 * The "whoomp" when the DeLorean's trails ignite at 88 mph: a deep thump with a burst of rushing flame noise.
 */
function sfxIgnite() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(70, t, 0.35, 'sawtooth', 0.22, 400, AU.master);
  tone(45, t + 0.03, 0.4, 'sine', 0.3, 300, AU.master);
  nz(t, 0.5, 900, 0.6, 0.18, 'lowpass', AU.master);
}
/**
 * A person's two-note whistle (for the player standing outside the car): a quick rise, then a longer fall, with a little vibrato
 * and breath.
 */
function sfxWhistle() {
  if (!A()) return;
  const c = AU.ctx,
    t = c.currentTime,
    o = c.createOscillator(),
    g = c.createGain(),
    v = c.createOscillator(),
    vg = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(1300, t);
  o.frequency.exponentialRampToValueAtTime(2000, t + 0.16);
  o.frequency.setValueAtTime(2000, t + 0.2);
  o.frequency.exponentialRampToValueAtTime(1500, t + 0.62);
  v.frequency.value = 22;
  vg.gain.value = 22;
  v.connect(vg);
  vg.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.13, t + 0.03);
  g.gain.setValueAtTime(0.13, t + 0.16);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.66);
  o.connect(g);
  g.connect(AU.master);
  o.start(t);
  v.start(t);
  o.stop(t + 0.7);
  v.stop(t + 0.7);
  nz(t, 0.6, 5200, 2, 0.012, 'bandpass', AU.master);
}
/**
 * A rubbery spring "boing" for the rocking car.
 * @param {number} k Pitch factor (1 is normal).
 */
function sfxBoing(k) {
  if (!A()) return;
  const c = AU.ctx,
    t = c.currentTime,
    o = c.createOscillator(),
    g = c.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(180 * k, t);
  o.frequency.exponentialRampToValueAtTime(430 * k, t + 0.07);
  o.frequency.exponentialRampToValueAtTime(150 * k, t + 0.26);
  g.gain.setValueAtTime(0.09, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
  o.connect(g);
  g.connect(AU.master);
  o.start(t);
  o.stop(t + 0.32);
}
/**
 * A cheerful little giggle: four quick rising notes.
 */
function sfxGiggle() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  [880, 1046, 1175, 1318].forEach((f, i) =>
    tone(f * (i % 2 ? 1.04 : 1), t + i * 0.07, 0.06, 'sine', 0.05, 3000, AU.master)
  );
}
/**
 * A slide-whistle "ta-da" to end the scene.
 */
function sfxTada() {
  if (!A()) return;
  const c = AU.ctx,
    t = c.currentTime,
    o = c.createOscillator(),
    g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(500, t);
  o.frequency.exponentialRampToValueAtTime(1800, t + 0.45);
  g.gain.setValueAtTime(0.07, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
  o.connect(g);
  g.connect(AU.master);
  o.start(t);
  o.stop(t + 0.6);
  tone(1568, t + 0.5, 0.25, 'square', 0.04, 3000, AU.master);
}
/**
 * A soft click-gurgle while the pump runs (called a few times a second).
 */
function sfxPumpTick() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(210 + Math.random() * 60, t, 0.06, 'triangle', 0.05, 900, AU.master);
  nz(t, 0.05, 1400, 1, 0.03, 'bandpass', AU.master);
}
/**
 * Duct tape ripping noise.
 */
function sfxTape() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  nz(t, 0.35, 2800, 0.5, 0.25, 'highpass');
}
/**
 * Radio static burst that fades out over d seconds (to a low hiss on the news station, silent otherwise).
 * @param {number} d - fade time in seconds
 * Uses/changes: S.station, AU.st
 */
function sfxStatic(d) {
  if (!A() || !AU.st) return;
  const t = AU.ctx.currentTime;
  AU.st.gain.cancelScheduledValues(t);
  AU.st.gain.setValueAtTime(0.5, t);
  AU.st.gain.linearRampToValueAtTime(STATIONS[S.station].kind === 'news' ? 0.14 : 0.0, t + d);
}
// ambulance siren state: sirT = time of next pitch flip, sirF = current note (0 or 1)
let sirT = 0,
  sirF = 0;
/**
 * Radio sequencer, run every 40 ms by setInterval. Schedules notes about 0.15 s ahead of the audio clock, one step per eighth note of the station tempo (60 / bpm / 2 s). Resets its timeline when it has fallen behind or the station changed.
 * Uses/changes: AU (next, step), S.station
 */
function radioTick() {
  const c = AU.ctx;
  if (!c || c.state !== 'running') return;
  const st = STATIONS[S.station];
  if (!st.bpm) {
    AU.next = 0;
    return;
  }
  if (!AU.next || AU.next < c.currentTime - 0.2) {
    AU.next = c.currentTime + 0.06;
    AU.step = 0;
  }
  const sd = 60 / st.bpm / 2;
  while (AU.next < c.currentTime + 0.15) {
    playStep(st, AU.step++, AU.next);
    AU.next += sd;
  }
}
// Default chord loops (4 bars of [root Hz, semitone offsets]) and melody notes (Hz) for son and salsa stations.
const SON_CH = [
  [110, [0, 3, 7]],
  [146.8, [0, 3, 7]],
  [164.8, [0, 4, 7, 10]],
  [110, [0, 3, 7]]
];
const SAL_CH = [
  [146.8, [0, 3, 7, 10]],
  [98, [0, 4, 7, 10]],
  [130.8, [0, 4, 7]],
  [110, [0, 4, 7, 10]]
];
const SON_SC = [440, 523.3, 587.3, 659.3, 784],
  SAL_SC = [523.3, 587.3, 659.3, 784, 880];
// PHR: four melody phrases of 8 steps; each value indexes the station scale (sc), -1 is a rest.
const PHR = [
  [0, -1, 1, -1, 2, -1, 1, 0],
  [2, -1, 3, 2, -1, 1, -1, 0],
  [4, 3, -1, 2, -1, 1, 0, -1],
  [0, 1, 2, -1, 3, 4, -1, 2]
];
/**
 * Plays one step of the bolero and rumba patterns (bass, chord arpeggio, percussion, occasional melody note).
 * @param {Object} st - station from STATIONS (needs ch and sc)
 * @param {number} n - running step counter (8 steps per bar)
 * @param {number} t - audio-clock start time
 * Uses/changes: AU
 */
function playOther(st, n, t) {
  const bar = Math.floor(n / 8) % 4,
    s = n % 8,
    s16 = n % 16,
    ch = st.ch[bar],
    root = ch[0],
    tri = ch[1],
    f = x => root * Math.pow(2, x / 12);
  if (st.kind === 'bolero') {
    if (s === 0 || s === 4) tone(root, t, 0.6, 'sine', 0.4, 350);
    tone(f(tri[[0, 1, 2, 1, 0, 1, 2, 3][s] % tri.length]) * 4, t, 0.45, 'triangle', 0.08, 2800);
    if (s === 2 || s === 6) {
      tone(190, t, 0.1, 'sine', 0.18, 500);
      nz(t, 0.04, 1500, 1, 0.08, 'bandpass', AU.rin);
    }
    if (s === 0 || s === 4) {
      const ph = PHR[(bar + Math.floor(n / 32)) % 4][s];
      if (ph >= 0) tone(st.sc[ph], t, 0.8, 'sine', 0.07, 2500);
    }
    nz(t, 0.03, 6000, 1, 0.03, 'highpass', AU.rin);
  } else {
    if ([0, 3, 7, 10, 12].includes(s16)) {
      tone(1900, t, 0.05, 'sine', 0.16);
      nz(t, 0.03, 3000, 3, 0.1, 'bandpass', AU.rin);
    }
    const cg = {0: 150, 2: 260, 3: 0, 4: 150, 6: 260, 7: 0};
    if (s in cg) {
      if (cg[s]) tone(cg[s], t, 0.14, 'sine', 0.28, 700);
      else nz(t, 0.06, 1100, 1.5, 0.22, 'bandpass', AU.rin);
    }
    if (s % 2 === 0) nz(t, 0.03, 2600, 2, 0.1, 'bandpass', AU.rin);
    if (s === 0) tone(root, t, 0.4, 'triangle', 0.25, 400);
    if (Math.random() < 0.18) tone(520 + Math.random() * 500, t, 0.1, 'sine', 0.08, 3000);
    const ph = PHR[(bar + Math.floor(n / 16)) % 4][s];
    if (ph >= 0 && bar % 2) tone(st.sc[ph] * 0.5, t, 0.25, 'triangle', 0.06, 2500);
  }
}
/**
 * Plays one step of the radio music at time t. Bolero and rumba go to playOther; son and salsa are built here (bass, arpeggio, clave-like hits, hi-hat, salsa extras, melody).
 * @param {Object} st - station from STATIONS
 * @param {number} n - running step counter (8 steps per bar, chord changes each bar)
 * @param {number} t - audio-clock start time
 * Uses/changes: AU
 */
function playStep(st, n, t) {
  if (MORE_KINDS.includes(st.kind)) {
    playMore(st, n, t);
    return;
  }
  if (st.kind === 'bolero' || st.kind === 'rumba') {
    playOther(st, n, t);
    return;
  }
  const sal = st.kind === 'salsa',
    bar = Math.floor(n / 8) % 4,
    s = n % 8,
    s16 = n % 16,
    ch = (st.ch || (sal ? SAL_CH : SON_CH))[bar],
    root = ch[0],
    tri = ch[1];
  const f = x => root * Math.pow(2, x / 12);
  if (s === 3) tone(root, t, 0.28, 'sine', 0.5, 400);
  if (s === 6 || (sal && s === 7)) tone(root * (s === 6 ? 1.5 : 1), t, 0.22, 'sine', 0.42, 400);
  const ap = sal ? [-1, 0, 1, -1, 2, 1, 0, 2] : [-1, 0, 1, -1, 2, 1, -1, 0];
  if (ap[s] >= 0) tone(f(tri[ap[s] % tri.length]) * 4, t, 0.2, 'triangle', 0.11, 3500);
  if (!sal && [0, 3, 6, 10, 12].includes(s16)) {
    tone(1900, t, 0.05, 'sine', 0.16);
    nz(t, 0.03, 3000, 3, 0.1, 'bandpass', AU.rin);
  }
  if (sal && [0, 3, 6, 10, 12].includes(s16)) {
    tone(2100, t, 0.04, 'sine', 0.1);
  }
  if (s === 4 || s === 7) tone(170, t, 0.12, 'sine', 0.25, 600);
  if (s === 3 || s === 6) nz(t, 0.05, 1000, 1.4, 0.15, 'bandpass', AU.rin);
  nz(t, 0.03, 7000, 1, s % 2 ? 0.04 : 0.08, 'highpass', AU.rin);
  if (sal) {
    if (s % 2 === 0) {
      tone(560, t, 0.06, 'square', 0.05, 3000);
      tone(840, t, 0.06, 'square', 0.04, 3000);
    }
    if ((bar % 2 === 0 && s === 0) || (bar % 2 === 1 && (s === 3 || s === 6))) {
      tri.forEach(x => tone(f(x) * 4, t, 0.16, 'sawtooth', 0.045, 2400));
    }
  }
  const ph = PHR[(bar + Math.floor(n / 32)) % 4][s];
  if (ph >= 0) tone((st.sc || (sal ? SAL_SC : SON_SC))[ph], t, sal ? 0.2 : 0.3, 'triangle', 0.07, 3000);
}
/**
 * Per-frame update of the continuous sounds: engine pitch, filter and volume from speed, throttle and engine type (v8, diesel or default); skid noise from sideways speed; siren volume from the nearest chasing cop or ambulance within 600 px; radio volume (ducked during news, silent on title or pause) and static.
 * Uses/changes: reads me, S, cars, ENG; sets AU node parameters
 */
function engAudio() {
  if (!AU.ctx) return;
  const e = AU.eng,
    c = AU.ctx,
    t = c.currentTime,
    en = ENG[me.engine];
  // rpm is a 0..1 estimate from speed, throttle and a small idle offset
  const run = S.mode !== 'title' && !me.stall && !S.foot,
    sp = Math.hypot(me.vx, me.vy),
    rpm = clamp(sp / en.maxV, 0, 1) * 0.7 + Math.max(0, me.thr) * 0.25 + 0.12;
  let f0, lp, lf, dep;
  if (en.snd === 'v8') {
    f0 = 34 + rpm * 62;
    lp = 380 + rpm * 650;
    lf = f0 * 0.5;
    dep = 0.5;
  } else if (en.snd === 'diesel') {
    f0 = 24 + rpm * 40;
    lp = 260 + rpm * 360;
    lf = f0 * 0.5;
    dep = 0.9;
  } else if (en.snd === 'volga') {
    // a smooth four-cylinder: a steady purr
    f0 = 46 + rpm * 78;
    lp = 520 + rpm * 700;
    lf = f0 * 0.5;
    dep = 0.12;
  } else if (en.snd === 'zil') {
    // a lorry V8: a slow, heavy lope
    f0 = 26 + rpm * 46;
    lp = 300 + rpm * 520;
    lf = f0 * 0.38;
    dep = 0.75;
  } else if (en.snd === 'pdiesel') {
    // a modern diesel: lighter than the tractor, with a soft clatter
    f0 = 31 + rpm * 52;
    lp = 560 + rpm * 780;
    lf = f0 * 0.72;
    dep = 0.55;
  } else {
    f0 = 52 + rpm * 88;
    lp = 650 + rpm * 900;
    lf = f0 * 0.5;
    dep = 0.3;
  }
  // the exhaust pipe changes the brightness, depth, speed and loudness of the rumble
  const ex = EXHAUST[S.exh] || EXHAUST.std;
  lp *= ex.lp;
  lf *= ex.lf;
  dep *= ex.dep;
  if (run && S.mode === 'play') exhaustPops(rpm, me.thr, t);
  e.o1.frequency.setTargetAtTime(f0, t, 0.05);
  e.o2.frequency.setTargetAtTime(en.snd === 'diesel' ? f0 * 1.5 : f0 * 0.5, t, 0.05);
  e.ef.frequency.setTargetAtTime(lp, t, 0.05);
  e.lfo.frequency.setTargetAtTime(lf, t, 0.05);
  e.lg.gain.setTargetAtTime(dep, t, 0.1);
  // silent while paused (and on the title); a quiet hum under the other screens (talk, map, garage...)
  const vol =
    (run && S.mode === 'play' ? 0.05 + 0.07 * rpm : run && S.mode !== 'title' && S.mode !== 'paused' ? 0.025 : 0) * ex.vol;
  // a stolen horse carriage has no engine: the hum is muted and hoofbeats (clip-clop) follow the speed instead
  const horse = !!me.stolen && me.stolen.t === 'cart';
  e.eg.gain.setTargetAtTime(S.fly || horse ? 0 : me.cough > 0 ? vol * 0.2 : vol, t, 0.08);
  if (horse && run && S.mode === 'play' && sp > 6 && A() && t >= (AU.hoofT || 0)) {
    const gap = clamp(0.62 - sp / 190, 0.2, 0.62);
    AU.hoofT = t + gap;
    AU.hoofL = !AU.hoofL;
    const v = 0.1 + 0.08 * clamp(sp / 80, 0, 1);
    nz(t, 0.05, AU.hoofL ? 1100 : 850, 3, v, 'bandpass');
    tone(AU.hoofL ? 210 : 165, t, 0.07, 'triangle', v * 0.8, 900, AU.master);
  }
  // flying: the fan roar, drone and whine take over from the engine
  {
    const fs = AU.flyS,
      on = S.fly && S.mode === 'play',
      v = clamp(sp / 400, 0, 1);
    fs.fg.gain.setTargetAtTime(on ? 0.1 + 0.15 * v : 0, t, 0.3);
    fs.ff.frequency.setTargetAtTime(350 + v * 1100, t, 0.25);
    fs.h1.frequency.setTargetAtTime(58 + v * 32, t, 0.3);
    fs.hg.gain.setTargetAtTime(on ? 0.05 + 0.04 * v : 0, t, 0.3);
    fs.h2.frequency.setTargetAtTime(1100 + v * 700, t, 0.3);
    fs.wg.gain.setTargetAtTime(on ? 0.004 + 0.01 * v : 0, t, 0.3);
  }
  // sideways speed component; skid noise starts above 65 and reaches full at 185
  const slip = Math.abs(-me.vx * Math.sin(me.a) + me.vy * Math.cos(me.a));
  AU.skid.gain.setTargetAtTime(S.mode === 'play' ? clamp((slip - 65) / 120, 0, 1) * 0.07 : 0, t, 0.05);
  // siren
  // Two different sirens, each as loud as the nearest car of its kind within 600 px: police in a chase (a rising and falling
  // yelp) and ambulances on a call (a slower two-tone nee-naw).
  let mdP = 1e9,
    mdA = 1e9;
  cars.forEach(c => {
    const d = Math.hypot(c.x - me.x, c.y - me.y);
    if (c.kind === 'cop' && c.state === 'chase') mdP = Math.min(mdP, d);
    else if (c.kind === 'amb' && c.state === 'go') mdA = Math.min(mdA, d);
  });
  const on = S.mode !== 'title' && S.mode !== 'paused';
  AU.sirenP.gain.setTargetAtTime(on && mdP < 600 ? clamp(1 - mdP / 600, 0, 1) * 0.04 : 0, t, 0.1);
  AU.siren.gain.setTargetAtTime(on && mdA < 600 ? clamp(1 - mdA / 600, 0, 1) * 0.05 : 0, t, 0.1);
  // police yelp: the pitch glides between 650 and 1500 Hz about 2.2 times a second (triangle sweep, exponential in pitch)
  {
    const ph = (t * 2.2) % 1,
      tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    AU.soP.frequency.setTargetAtTime(650 * Math.pow(1500 / 650, tri), t, 0.012);
  }
  // ambulance: two clear notes, 520 and 690 Hz, 0.65 s each
  if (t > sirT) {
    sirT = t + 0.65;
    sirF ^= 1;
    AU.so.frequency.setValueAtTime(sirF ? 690 : 520, t);
  }
  // radio level
  const st = STATIONS[S.station];
  AU.rout.gain.setTargetAtTime(
    S.mode === 'title' || S.mode === 'paused' ? 0 : S.intr > 0 && st.bpm ? 0.12 : 0.42,
    t,
    0.15
  );
  if (st.kind === 'news' || S.intr > 0) {
    AU.st.gain.setTargetAtTime(0.05 + Math.random() * 0.08, t, 0.03);
  } else AU.st.gain.setTargetAtTime(0, t, 0.1);
}
/**
 * Tunes the radio by d stations (wraps around), plays static, and on the news station shows a ticker and speaks an intro.
 * @param {number} [d] - step, default 1 (use -1 for back)
 * Uses/changes: S (station, ticker), AU
 */
function nextStation(d) {
  S.station = (S.station + (d || 1) + STATIONS.length) % STATIONS.length;
  if (AU.ctx) {
    AU.next = 0;
    sfxStatic(0.5);
    AU.st.gain.setValueAtTime(0.4, AU.ctx.currentTime);
  }
  if (STATIONS[S.station].kind === 'news') {
    S.ticker = {es: 'Noticiero Nacional. Desde La Habana…', en: '(news static)', t: 4};
    speak('Noticiero nacional, desde La Habana.');
  } else {
    try {
      speechSynthesis.cancel();
    } catch (e) {}
  }
}

/** The grid fails: a falling hum and a thump. */
function sfxPowerDown() {
  if (!A()) return;
  const c = AU.ctx,
    t = c.currentTime,
    o = c.createOscillator(),
    g = c.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(40, t + 1.4);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.1, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
  const fl = c.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = 500;
  o.connect(fl);
  fl.connect(g);
  g.connect(AU.master);
  o.start(t);
  o.stop(t + 1.6);
  tone(60, t + 1.4, 0.3, 'sine', 0.25, 200, AU.master);
}
/** The grid is back: a rising hum and a click. */
function sfxPowerUp() {
  if (!A()) return;
  const c = AU.ctx,
    t = c.currentTime,
    o = c.createOscillator(),
    g = c.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(50, t);
  o.frequency.exponentialRampToValueAtTime(260, t + 0.9);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.08, t + 0.1);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
  const fl = c.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = 700;
  o.connect(fl);
  fl.connect(g);
  g.connect(AU.master);
  o.start(t);
  o.stop(t + 1.05);
  nz(t + 0.95, 0.05, 3000, 1, 0.12, 'highpass', AU.master);
}

/**
 * One beat of a helicopter rotor: a low thump with a little air. Called about ten times a second while a helicopter is near.
 * @param {number} v Loudness 0..1 (from the distance).
 */
function sfxRotor(v) {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(58, t, 0.09, 'sine', 0.16 * v, 220, AU.master);
  nz(t, 0.07, 500, 0.7, 0.07 * v, 'lowpass', AU.master);
}
