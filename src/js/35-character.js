// Character creator screen (name, gender, skin, hair), save export/import, and the click wiring for most buttons in the page.
// Uses: S, CH (character settings), the DOM helper $, and helpers from other files (drawAvatar, applyGender, retranslate, snapshot, loadGame).
// Called by: startGame and the keydown handler in 34-input.js (chCancel on Escape); the rest is bound to DOM events at load.
/* ==================== character creator ==================== */
// CHM: 'new' (from the title screen) or 'edit' (from the pause menu). CHBAK: copy of CH taken on open, restored on cancel.
let CHM = 'new',
  CHBAK = null;
/**
 * Redraws the creator: gender buttons, skin and hair swatches, avatar preview, name placeholder and the romance note.
 * Uses/changes: reads CH; swatch clicks write CH.sk / CH.hc and repaint.
 */
function chPaint() {
  document.querySelectorAll('#charc .chseg .btn').forEach(b => b.classList.toggle('on', b.dataset.g === CH.g));
  [
    ['chSkin', SKINS, 'sk'],
    ['chHair', HAIRS, 'hc']
  ].forEach(([id, arr, k]) => {
    const e = $(id);
    e.innerHTML = '';
    arr.forEach((c, i) => {
      const d = document.createElement('i');
      d.style.background = c;
      if (CH[k] === i) d.className = 'on';
      d.onclick = () => {
        CH[k] = i;
        chPaint();
      };
      e.appendChild(d);
    });
  });
  drawAvatar($('chPrev'));
  $('chName').placeholder = FEM() ? 'La Mecánica' : 'El Mecánico';
  $('chNote').textContent = FEM()
    ? _t('Romance: papacitos hang out at the café, beach and club ♥')
    : _t('Romance: mamacitas hang out at the café, beach and club ♥');
}
/**
 * Switches the character's gender and refreshes text and preview. Does nothing if unchanged.
 * @param {string} g Gender code stored in CH.g (taken from the button's data-g; 'm' is the default).
 * Uses/changes: CH.g.
 */
function chGender(g) {
  if (CH.g === g) return;
  CH.g = g;
  applyGender();
  retranslate();
  chPaint();
}
/**
 * Opens the character creator.
 * @param {string} mode 'new' (shows Start, no Cancel) or 'edit' (shows Save changes and Cancel).
 * Uses/changes: CHM, CHBAK, S.chPrev (previous mode), S.mode becomes 'char'.
 */
function openChar(mode) {
  CHM = mode;
  CHBAK = Object.assign({}, CH);
  S.chPrev = S.mode;
  $('pause').classList.add('hidden');
  $('title').classList.add('hidden');
  $('chTitle').textContent = mode === 'new' ? 'CREATE YOUR CHARACTER' : 'EDIT CHARACTER';
  $('chOk').textContent = mode === 'new' ? '▶ Start hustling' : 'Save changes';
  $('chCancel').classList.toggle('hidden', mode === 'new');
  $('chName').value = CH.name;
  S.mode = 'char';
  $('charc').classList.remove('hidden');
  chPaint();
  setTimeout(() => {
    try {
      $('chName').focus();
    } catch (e) {}
  }, 50);
}
/**
 * Accepts the creator: stores the name (max 14 characters) and CH in localStorage ('gta_char'), then starts the game (new) or returns to the pause menu (edit).
 * Uses/changes: CH.name, S.mode.
 */
function chConfirm() {
  CH.name = cleanName($('chName').value);
  try {
    localStorage.setItem('gta_char', JSON.stringify(CH));
  } catch (e) {}
  $('charc').classList.add('hidden');
  if (CHM === 'new') {
    beginGame();
  } else {
    applyGender();
    retranslate();
    S.mode = 'paused';
    $('pause').classList.remove('hidden');
    try {
      pauseStats();
    } catch (e) {}
    toast(_t('Character updated.'), 'good');
  }
}
/**
 * Cancels editing and restores CH from CHBAK, then returns to the pause menu. Ignored in 'new' mode.
 * Uses/changes: CH, S.mode.
 */
function chCancel() {
  if (CHM === 'new') return;
  Object.assign(CH, CHBAK);
  applyGender();
  retranslate();
  $('charc').classList.add('hidden');
  S.mode = 'paused';
  $('pause').classList.remove('hidden');
}
document.querySelectorAll('#charc .chseg .btn').forEach(b => (b.onclick = () => chGender(b.dataset.g)));
$('chOk').onclick = chConfirm;
$('chCancel').onclick = chCancel;
$('chName').addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Enter') chConfirm();
  if (e.key === 'Escape') chCancel();
});

/**
 * Downloads the current game as a JSON file (name based on the character and date). Only works while playing or paused.
 * Uses: snapshot() from 28-save.js; adds game: 'almendrones' to the data.
 */
function exportFile() {
  if (S.mode !== 'play' && S.mode !== 'paused') return;
  try {
    const d = snapshot();
    d.game = 'almendrones';
    const blob = new Blob([JSON.stringify(d)], {type: 'application/json'}),
      a = document.createElement('a'),
      n = (CH.name || 'almendron').replace(/[^A-Za-z0-9_-]+/g, '_');
    a.href = URL.createObjectURL(blob);
    a.download = 'almendrones-' + n + '-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
    toast(_t('Save exported to a file.'), 'good');
  } catch (e) {
    toast(_t('Could not export the save.'), 'warn');
  }
}
/**
 * Reads a save file chosen by the user, validates it and loads it. Rejects files over 2,000,000 characters or invalid saves with a toast.
 * @param {File} f File from the file input (may be undefined).
 * Uses/changes: through loadGame, writeSave and refreshSaveUI in 28-save.js.
 */
function importFile(f) {
  if (!f) return;
  const r = new FileReader();
  r.onerror = () => toast(_t('Could not read that file.'), 'warn');
  r.onload = () => {
    let d = null;
    if (r.result.length > 2e6) {
      toast(_t('That file is too large to be a save.'), 'warn');
      return;
    }
    try {
      d = JSON.parse(r.result);
    } catch (e) {}
    d = prepareSave(d);
    if (!d || typeof d.S.money !== 'number') {
      toast(_t('That file is not a valid Almendrones save (or it is from a newer version).'), 'warn');
      return;
    }
    auInit();
    loadGame(d);
    writeSave(SAVEK);
    refreshSaveUI();
    window.focus();
    toast(_t('Save loaded from file.'), 'good');
  };
  r.readAsText(f);
}
$('expBtn').onclick = exportFile;
$('impBtn').onclick = () => {
  $('fileIn').value = '';
  $('fileIn').click();
};
$('impTitle').onclick = () => {
  $('fileIn').value = '';
  $('fileIn').click();
};
$('fileIn').onchange = e => importFile(e.target.files && e.target.files[0]);
$('chEdit').onclick = () => openChar('edit');
$('muteBtn').onclick = () => {
  setMute(!MUTE);
  window.focus();
};
$('muteP').onclick = () => setMute(!MUTE);
$('bloodBtn').onclick = () => setBlood(!BLOOD);
setBlood(BLOOD);
setMute(MUTE);
applyDisplay();
setMini();
$('startBtn').onclick = startGame;
// The About dialog (credit and licence), from the title screen and the pause menu. While it is open it takes Esc and Enter before any other key handler.
const openAbout = () => $('about').classList.remove('hidden'),
  closeAbout = () => $('about').classList.add('hidden');
$('aboutTitle').onclick = openAbout;
// The pause menu shows the same text as a tab (a copy of the dialog's text).
$('pt-about').appendChild($('about').querySelector('.card > div').cloneNode(true));
$('aboutClose').onclick = closeAbout;
addEventListener(
  'keydown',
  e => {
    if ($('about').classList.contains('hidden')) return;
    if (e.code === 'Escape' || e.code === 'Enter') closeAbout();
    e.stopImmediatePropagation();
    e.preventDefault();
  },
  true
);
$('saveBtn').onclick = saveGame;
$('loadBtn').onclick = () => {
  const d = readSave(SAVEK);
  if (!d) {
    toast(_t('No saved game yet.'), 'warn');
    return;
  }
  loadGame(d);
};
$('loadSaveBtn').onclick = () => {
  auInit();
  loadGame(newestSave());
  window.focus();
};
refreshSaveUI();
$('resumeBtn').onclick = () => pause(false);
$('voiceBtn').onclick = () => {
  S.voice = !S.voice;
  if (!S.voice) {
    try {
      speechSynthesis.cancel();
    } catch (e) {}
  }
  pauseStats();
};
// Restart needs two clicks within 3 seconds (S.rsArm); the first click only arms it. Then all overlays are hidden and a new world is built.
$('newBtn').onclick = () => {
  const b = $('newBtn');
  if (!S.rsArm) {
    S.rsArm = 1;
    b.textContent = 'Click again to confirm restart';
    clearTimeout(S.rsT);
    S.rsT = setTimeout(() => {
      S.rsArm = 0;
      b.textContent = 'Restart game';
    }, 3000);
    return;
  }
  S.rsArm = 0;
  b.textContent = 'Restart game';
  ['pause', 'pull', 'talk', 'jump', 'jail', 'dance', 'rivals', 'paper', 'garage', 'bigmap', 'win'].forEach(id => {
    const e = $(id);
    e && e.classList.add('hidden');
  });
  setup();
  S.mode = 'play';
  S.permitWas = S.permit;
};
$('miniBtn').onclick = () => {
  S.miniMode = ((S.miniMode || 0) + 1) % 3;
  setMini();
};
$('rivBtn').onclick = () => {
  S.rivTab = 'riv';
  openRivals();
};
$('paperBtn').onclick = () => openPaper(S.paperD);
$('paperClose').onclick = closePaper;
$('fleetBtn').onclick = () => {
  S.rivTab = 'fleet';
  openRivals();
};
$('rivClose').onclick = closeRivals;
$('tabRiv').onclick = () => setRivTab('riv');
$('tabFleet').onclick = () => setRivTab('fleet');
$('zIn').onclick = () => zoomStep(1);
$('zOut').onclick = () => zoomStep(-1);
// Mouse wheel zooms the view during play and on the title screen (wheel down zooms out). In every other mode the wheel
// must reach the dialogs, so that a long pause menu, shop or help text can be scrolled: only handled events are cancelled.
$('stage').addEventListener(
  'wheel',
  e => {
    if (S.mode !== 'play' && S.mode !== 'title') return;
    e.preventDefault();
    zoomStep(e.deltaY > 0 ? -1 : 1);
  },
  {passive: false}
);
S.miniMode = 0;
setZoom(4 / 3);
setMini();
$('bribeBtn').onclick = bribe;
$('floorBtn').onclick = floorIt;
$('leaveBtn').onclick = closeGarage;
$('shop').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b && !b.disabled) buy(b.dataset.id);
});
$('contBtn').onclick = () => {
  $('win').classList.add('hidden');
  S.mode = 'play';
};
$('restartBtn').onclick = () => {
  $('win').classList.add('hidden');
  setup();
  S.mode = 'play';
  S.permitWas = S.permit;
};
/**
 * Scales the 960x600 stage to fit the browser window and sets the --ui CSS variable (UI size factor, between 0.75 and 1).
 * Runs once at load and on every window resize.
 */
function fit() {
  const s = Math.min(innerWidth / 960, innerHeight / 600);
  document.documentElement.style.setProperty('--ui', (Math.min(1, Math.max(0.75, 1.35 / s)) * UIS).toFixed(3));
  // The stage keeps the scale of the 960x600 fit but grows on the longer axis to cover the whole window.
  const w = Math.max(960, Math.round(innerWidth / s)),
    h = Math.max(600, Math.round(innerHeight / s)),
    st = $('stage');
  st.style.width = w + 'px';
  st.style.height = h + 'px';
  $('cv').style.width = w + 'px';
  $('cv').style.height = h + 'px';
  st.style.transform = 'translate(' + (-w / 2) * s + 'px,' + (-h / 2) * s + 'px) scale(' + s + ')';
  if (w !== SW || h !== SH) {
    SW = w;
    SH = h;
    setZoom(Z);
  }
}
addEventListener('resize', fit);
fit();
