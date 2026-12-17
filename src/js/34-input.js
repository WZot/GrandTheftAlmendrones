/* ==================== input & flow ==================== */
let Z = 1.3;
function setZoom(z) {
  Z = clamp(Math.round(z * 20) / 20, 0.8, 2.2);
  VW = Math.round(480 * Z);
  VH = Math.round(300 * Z);
  cv.width = VW;
  cv.height = VH;
  ctx.imageSmoothingEnabled = false;
  const t = $('zTxt');
  if (t) t.textContent = _t('zoom {0}%', Math.round(100 / Z));
}
function setMini() {
  const m = S.miniMode || 0,
    e = $('mini');
  e.style.display = m === 2 ? 'none' : 'block';
  e.classList.toggle('sm', m === 1);
  $('mpanel').style.top = (m === 0 ? 206 : m === 1 ? 130 : 10) + 'px';
  const b = $('miniBtn');
  if (b) b.textContent = _t('Minimap: {0}', [_t('large'), _t('small'), _t('hidden')][m]);
}
function startGame() {
  auInit();
  openChar('new');
}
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
    ['Missions', Object.keys(S.done).length + '/7'],
    ['Reputation', repTitle()],
    ['Charisma', charisma()],
    ['Clean dates', S.cleanDates + '/10'],
    ['Homes', Object.keys(S.props).length + '/5'],
    ['Arrests', S.jails || 0],
    ['Heat', Math.ceil(S.heat - 1e-6) + '/5'],
    ['Permit', S.permit > 0 ? Math.ceil(S.permit) + 's' : 'NONE'],
    ['Engine', _t('{0}% health', Math.ceil(100 - me.brk))]
  ];
  $('pStats').innerHTML = st
    .map(
      a =>
        '<div style="background:#1a0f1c;border:2px solid #000;padding:4px"><div style="color:#bda9c4">' +
        a[0] +
        '</div><b style="font-size:15px;color:var(--yel)">' +
        a[1] +
        '</b></div>'
    )
    .join('');
  $('voiceBtn').textContent = S.voice ? _t('News voice: ON') : _t('News voice: OFF');
}
function pTab(t) {
  S.pTab = t;
  document.querySelectorAll('.ptab').forEach(e => e.classList.toggle('hidden', e.id !== 'pt-' + t));
  document.querySelectorAll('.ptb').forEach(b => (b.style.opacity = b.dataset.t === t ? 1 : 0.55));
  const c = document.querySelector('#pause .card');
  if (c) c.scrollTop = 0;
}
document.querySelectorAll('.ptb').forEach(b => (b.onclick = () => pTab(b.dataset.t)));
function pause(on) {
  if (on && S.mode === 'play') {
    S.mode = 'paused';
    pauseStats();
    pTab(S.pTab || 'stats');
    $('pause').classList.remove('hidden');
  } else if (!on && S.mode === 'paused') {
    S.mode = 'play';
    $('pause').classList.add('hidden');
  }
}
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
  ShiftLeft: 'run',
  ShiftRight: 'run'
};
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
  if (S.mode === 'won') {
    return;
  }
  if (S.mode === 'jail') return;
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
      const T = ['stats', 'keys', 'tips'];
      if (/^Digit[1-3]$/.test(e.code)) pTab(T[+e.code.slice(5) - 1]);
      else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        const i = T.indexOf(S.pTab || 'stats');
        pTab(T[(i + (e.code === 'ArrowRight' ? 1 : 2)) % 3]);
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
      sfxHonk(1);
      fx.push({k: 'text', x: me.x, y: me.y - 14, vy: -12, life: 0, max: 0.9, txt: '¡PIII PIII!', col: '#ffd166'});
      break;
    case 'KeyE':
      if (S.zone && S.zone.k === 'npc') {
        interact(S.zone.ref);
      } else if (S.zone && S.zone.k === 'garage') {
        if (Math.hypot(me.vx, me.vy) > 110) toast(_t('Slow down first!'), 'warn');
        else openGarage();
      } else if (S.zone && S.zone.k === 'chop') {
        if (Math.hypot(me.vx, me.vy) > 110) toast(_t('Slow down first!'), 'warn');
        else openChop();
      } else if (S.zone && S.zone.k === 'gas') {
        const c = Math.ceil((100 - me.fuel) * 1.5);
        if (me.fuel > 98) toast(_t('Tank is full.'));
        else if (S.money < c) toast(_t('Not enough pesos for a full tank.'), 'warn');
        else {
          S.money -= c;
          me.fuel = 100;
          sfxCash();
          toast(_t('Tank full. -${0}', c), 'good');
        }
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
      setZoom(Z + 0.1);
      break;
    case 'Equal':
    case 'NumpadAdd':
      setZoom(Z - 0.1);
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
addEventListener('keyup', e => {
  const k = KM[e.code];
  if (k) K[k] = 0;
});
addEventListener('blur', () => {
  for (const k in K) K[k] = 0;
  if (S.mode === 'play') pause(true);
});
