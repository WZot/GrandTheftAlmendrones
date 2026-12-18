// Keyboard, mouse and button wiring, plus the zoom/minimap/pause/title flow.
// Uses: S, me, K (held-key table), the DOM helper $, and handlers defined in other files (openGarage, bribe, useTape, ...).
// Called by: setZoom and setMini from 28-save.js (loadGame); pauseStats from 06-i18n-page.js; startGame and beginGame from the title and character screens.
/* ==================== input & flow ==================== */
// Current zoom as a percentage (ZP, always a multiple of 5, from 70 to 150, 100 by default: the normal view) and as a factor
// (Z = 133.3 / ZP, 0.89 to 1.9). The visible area is SW/2*Z by SH/2*Z world pixels (480x300 times Z in a 16:10 window): a
// bigger Z shows more.
let ZP = 100,
  Z = 400 / 3 / 100;
/**
 * Sets the zoom, rounded to the nearest 5 percent, and resizes the canvas to match (480x300 times Z).
 * @param {number} z Requested zoom factor (for example 1.3); rounded to a whole 5% step between 45% and 125%.
 * Uses/changes: ZP, Z, VW, VH, cv, ctx and the #zTxt label.
 */
function setZoom(z) {
  ZP = clamp(Math.round(400 / 3 / z / 5) * 5, 70, 150);
  Z = 400 / 3 / ZP;
  VW = Math.round((SW / 2) * Z);
  VH = Math.round((SH / 2) * Z);
  cv.width = VW;
  cv.height = VH;
  ctx.imageSmoothingEnabled = false;
  const t = $('zTxt');
  if (t) t.textContent = ZP + '%';
}
/**
 * Steps the zoom by whole 5% steps. @param {number} n Steps: positive zooms in (a smaller area, bigger things), negative out.
 */
function zoomStep(n) {
  setZoom(400 / 3 / (ZP + n * 5));
}
/**
 * Applies S.miniMode to the minimap: 0 large, 1 small, 2 hidden. Also moves the mission panel so it sits below the minimap.
 * Uses/changes: reads S.miniMode; changes #mini, #mpanel and #miniBtn.
 */
function setMini() {
  const m = S.miniMode || 0,
    e = $('mini');
  e.style.display = m === 2 ? 'none' : 'block';
  // The minimap keeps the shape of the map (one pixel per tile), 190 or 110 pixels high.
  const h = m === 1 ? 110 : 190;
  e.style.height = h + 'px';
  e.style.width = Math.round((h * MW) / MH) + 'px';
  $('mpanel').style.top = (m === 2 ? 10 : h + 19) + 'px';
  const b = $('miniBtn');
  if (b) b.textContent = _t('Minimap: {0}', [_t('large'), _t('small'), _t('hidden')][m]);
}
/**
 * Title-screen start: initialises audio and opens the character creator in 'new' mode (which then calls beginGame).
 */
function startGame() {
  auInit();
  openChar('new');
}
/**
 * Leaves the title screen, builds a fresh world with setup() and starts play with the two intro toasts.
 * Uses/changes: S.mode, S.permitWas (remembers the permit value for later change detection).
 */
function beginGame() {
  auInit();
  $('title').classList.add('hidden');
  $('hud').classList.remove('hidden');
  setup();
  S.mode = 'play';
  S.permitWas = S.permit;
  toast(_t('Honk [H] near the yellow "!" passengers. Cyan ring = drop-off.'), 'good');
  setTimeout(() => toast(_t('Need fuel/permit? The garage is right behind you. Watch the engine health!')), 3600);
  window.focus();
}
/**
 * Fills the pause menu's stats tab (name, money, fleet, missions, heat, permit, engine) and the voice button label.
 * Uses: S, me, CH, repTitle(), charisma(). Also called after a language change while paused.
 */
function pauseStats() {
  {
    const e = $('pName');
    if (e) e.textContent = '♦ ' + (CH.name || (FEM() ? 'La Mecánica' : 'El Mecánico'));
  }
  const st = [
    ['Money', '$' + Math.floor(S.money)],
    ['Fleet', S.fleetN() + 1 + '/5'],
    ['Fares done', S.delivered],
    ['Earned', '$' + Math.floor(S.earned + S.fleetEarn)],
    ['Missions', Object.keys(S.done).filter(k => k !== 'last').length + '/' + GIVERS.length],
    ['Reputation', repTitle()],
    ['Charisma', charisma()],
    ['Clean dates', S.cleanDates + '/10'],
    ['Homes', Object.keys(S.props).length + '/5'],
    ['Arrests', S.jails || 0],
    ['Heat', Math.ceil(S.heat - 1e-6) + '/5'],
    ['Permit', S.permit > 0 ? Math.ceil(S.permit) + 's' : 'NONE'],
    ['Engine', _t('{0}% health', Math.ceil(100 - me.brk))],
    [
      me.stolen && me.stolen.owned ? 'Car' : 'Stolen car',
      me.stolen
        ? me.stolen.owned
          ? modelName(me.stolen.t)
          : S.hotT > 0
            ? _t('hot {0}s', Math.ceil(S.hotT))
            : _t('cold')
        : '–'
    ],
    ['Perks', perkText() || '–', 3]
  ];
  $('pStats').innerHTML = st
    .map(
      a =>
        '<div style="background:#1a0f1c;border:2px solid #000;padding:8px 4px' +
        (a[2] ? ';grid-column:span ' + a[2] : '') +
        '"><div style="color:#bda9c4;margin-bottom:2px">' +
        a[0] +
        '</div><b style="font-size:15px;color:var(--yel)">' +
        a[1] +
        '</b></div>'
    )
    .join('');
  $('voiceBtn').textContent = S.voice ? _t('News voice: ON') : _t('News voice: OFF');
}
/**
 * Shows one tab of the pause menu and dims the other tab buttons.
 * @param {string} t Tab id: 'stats', 'keys', 'tips', 'set' or 'about'.
 * Uses/changes: S.pTab.
 */
function pTab(t) {
  S.pTab = t;
  document.querySelectorAll('.ptab').forEach(e => e.classList.toggle('hidden', e.id !== 'pt-' + t));
  document.querySelectorAll('.ptb').forEach(b => {
    b.style.opacity = b.dataset.t === t ? 1 : 0.7;
    b.classList.toggle('on', b.dataset.t === t);
  });
  const c = document.querySelector('#pause .card');
  if (c) c.scrollTop = 0;
}
document.querySelectorAll('.ptb').forEach(b => (b.onclick = () => pTab(b.dataset.t)));
/**
 * Pauses or resumes. Only switches between 'play' and 'paused'; in any other mode it does nothing.
 * @param {boolean} on True to pause (opens the menu on the last used tab), false to resume.
 * Uses/changes: S.mode.
 */
function pause(on) {
  if (on && S.mode === 'play') {
    flyEnd(true);
    S.mode = 'paused';
    pauseStats();
    pTab(S.pTab || 'stats');
    $('pause').classList.remove('hidden');
  } else if (!on && S.mode === 'paused') {
    S.mode = 'play';
    $('pause').classList.add('hidden');
  }
}
// Maps KeyboardEvent.code to a held-key name in K. Used for movement and run (Shift) only; other keys are handled in the keydown switch.
const KM = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'space',
  KeyE: 'e',
  ShiftLeft: 'run',
  ShiftRight: 'run'
};
// Main key handler. Which keys do anything depends on S.mode: each non-play mode has its own small block below that returns early.
// Held keys (K) are set before the auto-repeat check; one-shot actions are skipped for e.repeat.
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (S.mode === 'char') {
    if (e.code === 'Escape') chCancel();
    return;
  }
  const k = KM[e.code];
  if (k) {
    K[k] = 1;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  }
  if (e.repeat) return;
  if (S.mode === 'title') {
    if (e.code === 'Enter') startGame();
    return;
  }
  // Won screen and jail ignore keys (they use buttons / timers).
  if (S.mode === 'won') {
    return;
  }
  if (S.mode === 'jail') return;
  if (S.mode === 'paper') {
    if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'KeyN') closePaper();
    return;
  }
  if (S.mode === 'rivals') {
    if (e.code === 'Escape' || e.code === 'KeyI' || e.code === 'KeyO') closeRivals();
    return;
  }
  if (S.mode === 'dance') {
    if (window.__danceKey) window.__danceKey(e);
    return;
  }
  if (S.mode === 'talk') {
    if (e.code === 'Escape') closeTalk();
    else if (/^Digit[1-9]$/.test(e.code)) {
      // Digit1..Digit9 click the matching dialogue button.
      const b = $('tkBtns').children[+e.code.slice(5) - 1];
      if (b) b.click();
    }
    return;
  }
  if (S.mode === 'map') {
    if (e.code === 'KeyM' || e.code === 'Escape') closeMap();
    else if (e.code === 'KeyC') S.wps.length = 0;
    return;
  }
  if (S.mode === 'paused') {
    if (e.code === 'Escape' || e.code === 'KeyP') pause(false);
    else {
      const T = ['stats', 'keys', 'tips', 'set', 'about'];
      if (/^Digit[1-5]$/.test(e.code)) pTab(T[+e.code.slice(5) - 1]);
      else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        const i = T.indexOf(S.pTab || 'stats');
        // +1 steps right; +4 modulo 5 is the same as one step left.
        pTab(T[(i + (e.code === 'ArrowRight' ? 1 : 4)) % 5]);
      }
    }
    return;
  }
  if (S.mode === 'garage') {
    if (e.code === 'Escape' || e.code === 'KeyE') closeGarage();
    return;
  }
  if (S.mode === 'pull') {
    if (e.code === 'KeyB') bribe();
    else if (e.code === 'KeyF') floorIt();
    return;
  }
  if (S.mode !== 'play') return;
  if (konami(e.code)) return;
  // Stalled engine: each Space/Enter press adds 20% of the jump-start bar; at 99% or more the engine restarts with brk (damage) set to 42.
  if (me.stall && (e.code === 'Space' || e.code === 'Enter')) {
    me.stall.prog = Math.min(1, me.stall.prog + 0.2);
    if (me.stall.prog >= 0.99) {
      me.stall = null;
      me.brk = 42;
      toast(_t('¡Arrancó! Engine back… for now.'), 'good');
      sfxStart();
      return;
    }
    sfxCrank();
    smoke(me.x + Math.cos(me.a) * 11, me.y + Math.sin(me.a) * 11, true);
  }
  switch (e.code) {
    case 'KeyH':
      S.hail = 1.2;
      if (S.foot) {
        // standing outside the car: a two-note whistle instead of the horn
        sfxWhistle();
        fx.push({
          k: 'text',
          x: S.foot.x,
          y: S.foot.y - 16,
          vy: -12,
          life: 0,
          max: 0.9,
          txt: '¡Fiu, fiuuu!',
          col: '#ffd166'
        });
        break;
      }
      sfxHonk(1, undefined, me.stolen && me.stolen.t);
      honkStreak();
      hornReact();
      loveHonk();
      carnivalHonk();
      fx.push({k: 'text', x: me.x, y: me.y - 14, vy: -12, life: 0, max: 0.9, txt: me.stolen ? '¡PIII PIII!' : hornText(), col: '#ffd166'});
      break;
    case 'KeyE':
      if (S.zone && S.zone.k === 'rock') {
        rockStart();
      } else if (S.zone && S.zone.k === 'npc') {
        interact(S.zone.ref);
      } else if (S.zone && S.zone.k === 'garage') {
        if (Math.hypot(me.vx, me.vy) > 110) toast(_t('Slow down first!'), 'warn');
        else openGarage();
      } else if (S.zone && S.zone.k === 'chop') {
        if (Math.hypot(me.vx, me.vy) > 110) toast(_t('Slow down first!'), 'warn');
        else openChop();
      } else if (S.zone && S.zone.k === 'gas') {
        // Refuelling happens while E is held: see pumpStep in 30-garage.js.
        if (tankFull()) toast(_t('Tank is full.'));
        else if (S.money < 1) toast(_t('Not enough pesos for a full tank.'), 'warn');
      }
      break;
    case 'KeyT':
      useTape();
      break;
    case 'KeyR':
      nextStation(e.shiftKey ? -1 : 1);
      break;
    case 'KeyM':
      openMap();
      break;
    case 'KeyG':
      toggleFoot();
      break;
    case 'KeyI':
      S.rivTab = 'riv';
      openRivals();
      break;
    case 'KeyO':
      S.rivTab = 'fleet';
      openRivals();
      break;
    case 'KeyN':
      S.miniMode = ((S.miniMode || 0) + 1) % 3;
      setMini();
      break;
    case 'Minus':
    case 'NumpadSubtract':
      zoomStep(-1);
      break;
    case 'Equal':
    case 'NumpadAdd':
      zoomStep(1);
      break;
    case 'KeyX':
      setMute(!MUTE);
      toast(MUTE ? 'Sound OFF' : 'Sound ON');
      break;
    case 'KeyV':
      S.voice = !S.voice;
      if (!S.voice) {
        try {
          speechSynthesis.cancel();
        } catch (e) {}
      }
      toast(S.voice ? _t('News voice ON') : _t('News voice OFF'));
      break;
    case 'Escape':
    case 'KeyP':
      pause(true);
      break;
  }
});
// Releases the held-key flag for movement keys.
addEventListener('keyup', e => {
  const k = KM[e.code];
  if (k) K[k] = 0;
});
// Losing window focus clears all held keys and auto-pauses during play so the car does not keep driving.
addEventListener('blur', () => {
  for (const k in K) K[k] = 0;
  if (S.mode === 'play') pause(true);
});
// Info popups: hover (or click) a dash part to read in a small window what it shows. The text is in its data-tip attribute,
// kept up to date by the HUD code (tipSet in 33-hud.js); an open popup follows the text.
{
  const tip = $('dtip');
  let cur = null,
    off = 0;
  const hide = () => {
    cur = null;
    tip.classList.add('hidden');
  };
  const show = e => {
    cur = e;
    tip.textContent = e.dataset.tip;
    tip.classList.remove('hidden');
    const st = $('stage').getBoundingClientRect(),
      k = st.width / SW,
      r = e.getBoundingClientRect(),
      w = tip.offsetWidth,
      h = tip.offsetHeight,
      x = (r.left - st.left) / k + r.width / k / 2 - w / 2,
      y = (r.top - st.top) / k - h - 10;
    tip.style.left = clamp(Math.round(x), 6, SW - w - 6) + 'px';
    tip.style.top = Math.round(y < 6 ? (r.bottom - st.top) / k + 10 : y) + 'px';
  };
  document.addEventListener('mouseover', ev => {
    const t = ev.target.closest && ev.target.closest('[data-tip]');
    if (t && !$('hud').classList.contains('hidden') && S.mode !== 'title') show(t);
    else if (cur) hide();
  });
  document.addEventListener('click', ev => {
    const t = ev.target.closest && ev.target.closest('[data-tip]');
    if (!t || $('hud').classList.contains('hidden')) return;
    show(t);
    clearTimeout(off);
    off = setTimeout(hide, 5000);
  });
  setInterval(() => {
    if (!cur) return;
    if (S.mode === 'title' || !tip.textContent) return hide();
    if (tip.textContent !== cur.dataset.tip) tip.textContent = cur.dataset.tip;
  }, 250);
}
