/* ==================== display settings: text size, screen effects, reduced flashing ==================== */
// Settings are stored in localStorage (gta_ui, gta_fx, gta_calm), not in the save file, like the blood and sound settings.
// Used by: fit() in 35-character.js (text size), the siren beacons in 32-render.js (CALM), the pause buttons wired below.
// Text size: the HUD and dialogs are scaled by UIS on top of the automatic fit to the window. Allowed values in UI_SIZES.
const UI_SIZES = [1, 1.2, 1.4];
let UIS = 1;
// Screen effects: the scanline and vignette overlays (#scan, #vig). true = shown.
let FX = true;
// Reduced flashing: stops the blinking heat stars and slows the siren beacons so they do not strobe. Starts on when the
// system asks for reduced motion (prefers-reduced-motion) and the player has not chosen yet.
let CALM = false;
try {
  const u = parseFloat(localStorage.getItem('gta_ui'));
  if (UI_SIZES.includes(u)) UIS = u;
  FX = localStorage.getItem('gta_fx') !== '0';
  const c = localStorage.getItem('gta_calm');
  CALM = c === null ? !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) : c === '1';
} catch (e) {}
/**
 * Applies the three display settings to the page and updates the pause menu button labels.
 * Uses/changes: reads UIS, FX, CALM; toggles the nofx and calm classes on <body>; calls fit() to rescale the interface.
 */
function applyDisplay() {
  document.body.classList.toggle('nofx', !FX);
  document.body.classList.toggle('calm', CALM);
  const lab = (id, text) => {
    const e = $(id);
    if (e) e.textContent = text;
  };
  lab('uiBtn', _t('🔠 Text size: {0}%', Math.round(UIS * 100)));
  lab('fxBtn', FX ? _t('✨ Screen effects: ON') : _t('✨ Screen effects: OFF'));
  lab('calmBtn', CALM ? _t('⚡ Reduced flashing: ON') : _t('⚡ Reduced flashing: OFF'));
  fit();
}
/**
 * Stores one setting in localStorage (ignored when storage is blocked).
 * @param {string} k Key name. @param {string|number} v Value.
 */
function saveSetting(k, v) {
  try {
    localStorage.setItem(k, String(v));
  } catch (e) {}
}
/** Steps the text size to the next value in UI_SIZES (100, 120, 140 percent), saves it and applies it. */
function cycleUI() {
  UIS = UI_SIZES[(UI_SIZES.indexOf(UIS) + 1) % UI_SIZES.length];
  saveSetting('gta_ui', UIS);
  applyDisplay();
}
/** Turns the scanline and vignette overlays on or off, saves the choice and applies it. */
function toggleFX() {
  FX = !FX;
  saveSetting('gta_fx', FX ? '1' : '0');
  applyDisplay();
}
/** Turns reduced flashing on or off, saves the choice and applies it. */
function toggleCalm() {
  CALM = !CALM;
  saveSetting('gta_calm', CALM ? '1' : '0');
  applyDisplay();
}
$('uiBtn').onclick = cycleUI;
$('fxBtn').onclick = toggleFX;
$('calmBtn').onclick = toggleCalm;
