// Language core: the current language (LANG) and _t(), the template lookup used by game code for all new text.
// Depends on: GV (03-i18n-gender.js), FEM (02-character.js), localStorage (key gta_lang). STR_ES is filled by
// 05-i18n-es.js and 06-i18n-page.js. _t is called from nearly every file after this one.

// Current language: 'en' or 'es'. Read from localStorage; changed by setLang() in 06-i18n-page.js.
let LANG = 'en';
try {
  LANG = localStorage.getItem('gta_lang') === 'es' ? 'es' : 'en';
} catch (e) {}
/* i18n core: call _t(template, arg0, arg1) with an English template that has {0} and {1} placeholders. In Spanish the template is looked up in STR_ES
   (missing entries fall back to the English template, which the old layer below still translates by pieces). */
// English template -> Spanish text. Filled by 05-i18n-es.js and 06-i18n-page.js.
const STR_ES = {};
/**
 * Translates an English template and fills in {0}, {1}... with the arguments.
 * In Spanish it looks the template up in STR_ES (falls back to English). If the player is female it then swaps in the
 * gender variant from GV when one exists. A placeholder with no matching argument is left as written.
 * @param {string} k English template, e.g. 'Cash ${0}'.
 * @param {...*} a Values for {0}, {1}...
 * @returns {string}
 * Uses/changes: reads LANG, STR_ES, GV and FEM().
 */
function _t(k, ...a) {
  let s = (LANG === 'es' && STR_ES[k]) || k;
  if (FEM()) {
    const g = GV.get(s);
    if (g !== undefined) s = g;
  }
  return a.length ? s.replace(/\{(\d+)\}/g, (m, i) => (+i < a.length ? a[+i] : m)) : s;
}
