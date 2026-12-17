/* ==================== audio ==================== */
const AU = {ctx: null};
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
  {name: 'Noticiero AM 640', kind: 'news'}
];
let MUTE = false;
try {
  MUTE = localStorage.getItem('gta_mute') === '1';
} catch (e) {}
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
    AU.so = so;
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
const A = () => AU.ctx && AU.ctx.state === 'running';
function sfxHonk(v, x) {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  let vol = 0.09 * (v || 1);
  if (x !== undefined) vol *= clamp(1 - Math.abs(x - me.x) / 500, 0.1, 1);
  [311, 392].forEach(f => tone(f, t, 0.32, 'square', vol, 1800, AU.master));
}
function sfxCrash(imp) {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  nz(t, 0.3, 380, 0.8, clamp(imp / 110, 0.1, 0.8), 'lowpass');
  tone(70, t, 0.2, 'sine', clamp(imp / 150, 0.1, 0.5), null, AU.master);
}
function sfxThud() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(80, t, 0.12, 'sine', 0.25, null, AU.master);
  nz(t, 0.1, 500, 1, 0.15, 'lowpass');
}
function sfxPop() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  nz(t, 0.09, 900, 0.6, 0.4, 'highpass');
  tone(120, t, 0.07, 'square', 0.12, 900, AU.master);
}
function sfxStall() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  nz(t, 0.5, 300, 0.7, 0.5, 'lowpass');
  tone(90, t, 0.6, 'sawtooth', 0.2, 400, AU.master);
}
function sfxStart() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  for (let i = 0; i < 4; i++) tone(60 + i * 14, t + i * 0.07, 0.1, 'sawtooth', 0.2, 500, AU.master);
}
function sfxCrank() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(160, t, 0.08, 'sawtooth', 0.16, 500, AU.master);
  nz(t, 0.06, 700, 1, 0.2, 'bandpass');
}
function sfxBoard() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(523, t, 0.09, 'triangle', 0.12, null, AU.master);
  tone(784, t + 0.08, 0.12, 'triangle', 0.12, null, AU.master);
}
function sfxCash() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  tone(1175, t, 0.08, 'square', 0.06, 3000, AU.master);
  tone(1568, t + 0.07, 0.18, 'square', 0.06, 3000, AU.master);
}
function sfxTape() {
  if (!A()) return;
  const t = AU.ctx.currentTime;
  nz(t, 0.35, 2800, 0.5, 0.25, 'highpass');
}
function sfxStatic(d) {
  if (!A() || !AU.st) return;
  const t = AU.ctx.currentTime;
  AU.st.gain.cancelScheduledValues(t);
  AU.st.gain.setValueAtTime(0.5, t);
  AU.st.gain.linearRampToValueAtTime(STATIONS[S.station].kind === 'news' ? 0.14 : 0.0, t + d);
}
function sfxSiren() {}
let sirT = 0,
  sirF = 0;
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
const PHR = [
  [0, -1, 1, -1, 2, -1, 1, 0],
  [2, -1, 3, 2, -1, 1, -1, 0],
  [4, 3, -1, 2, -1, 1, 0, -1],
  [0, 1, 2, -1, 3, 4, -1, 2]
];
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
function playStep(st, n, t) {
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
function engAudio() {
  if (!AU.ctx) return;
  const e = AU.eng,
    c = AU.ctx,
    t = c.currentTime,
    en = ENG[me.engine];
  const run = S.mode !== 'title' && !me.stall && !S.foot && (me.fuel > 0 || true),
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
  } else {
    f0 = 52 + rpm * 88;
    lp = 650 + rpm * 900;
    lf = f0 * 0.5;
    dep = 0.3;
  }
  e.o1.frequency.setTargetAtTime(f0, t, 0.05);
  e.o2.frequency.setTargetAtTime(en.snd === 'diesel' ? f0 * 1.5 : f0 * 0.5, t, 0.05);
  e.ef.frequency.setTargetAtTime(lp, t, 0.05);
  e.lfo.frequency.setTargetAtTime(lf, t, 0.05);
  e.lg.gain.setTargetAtTime(dep, t, 0.1);
  const vol = run && S.mode === 'play' ? 0.05 + 0.07 * rpm : run && S.mode !== 'title' ? 0.025 : 0;
  e.eg.gain.setTargetAtTime(me.cough > 0 ? vol * 0.2 : vol, t, 0.08);
  const slip = Math.abs(-me.vx * Math.sin(me.a) + me.vy * Math.cos(me.a));
  AU.skid.gain.setTargetAtTime(S.mode === 'play' ? clamp((slip - 65) / 120, 0, 1) * 0.07 : 0, t, 0.05);
  // siren
  let md = 1e9;
  cars.forEach(c => {
    if ((c.kind === 'cop' && c.state === 'chase') || (c.kind === 'amb' && c.state === 'go'))
      md = Math.min(md, Math.hypot(c.x - me.x, c.y - me.y));
  });
  AU.siren.gain.setTargetAtTime(md < 600 && S.mode !== 'title' ? clamp(1 - md / 600, 0, 1) * 0.045 : 0, t, 0.1);
  if (t > sirT) {
    sirT = t + 0.38;
    sirF ^= 1;
    AU.so.frequency.setValueAtTime(sirF ? 900 : 660, t);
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
