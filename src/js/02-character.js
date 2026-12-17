// Player character data: skin and hair palettes, the CH record (name, gender, skin, hair) and the FEM() test.
// Depends on: localStorage (key gta_char). Read by 04-i18n-core.js (FEM), 27-romance.js, 29-onfoot.js,
// 28-save.js and 35-character.js (the character screen).

/* ---- character (appearance + who you romance) ---- */
// Skin tone colours (CSS hex), indexed by CH.sk (0..5).
const SKINS = ['#f6d3b0', '#e0b48c', '#d9a066', '#b9794a', '#8a5530', '#5a3520'];
// Hair colours (CSS hex), indexed by CH.hc (0..5).
const HAIRS = ['#1b1010', '#4a2a14', '#8a5a2c', '#d9b24a', '#b03a2e', '#9a9a9a'];
// The player's character: name (max 14 chars), g = 'm' or 'f', sk = skin index, hc = hair colour index.
// Restored from localStorage at load; invalid or missing data leaves the defaults.
/** Cleans a character name from any source (form, localStorage, save file): no markup characters or control codes, max 14 chars. */
const cleanName = v =>
  String(v == null ? '' : v)
    .replace(/[<>&"'`\u0000-\u001f]/g, '')
    .trim()
    .slice(0, 14);
let CH = {name: '', g: 'm', sk: 2, hc: 0};
try {
  const j = JSON.parse(localStorage.getItem('gta_char') || 'null');
  if (j && typeof j === 'object') {
    CH.name = cleanName(j.name);
    CH.g = j.g === 'f' ? 'f' : 'm';
    CH.sk = Math.max(0, Math.min(5, j.sk | 0));
    CH.hc = Math.max(0, Math.min(5, j.hc | 0));
  }
} catch (e) {}
/**
 * True when the player character is female. The love interests and many texts switch on this (see GV in 03-i18n-gender.js).
 * @returns {boolean}
 * Uses/changes: reads CH.g.
 */
const FEM = () => CH.g === 'f';
