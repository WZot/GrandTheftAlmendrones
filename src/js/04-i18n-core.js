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
/**
 * Plural helper: picks the singular or plural English template by the count n, then fills it in with _t(). The count
 * is always {0} in the template; extra arguments follow as {1}, {2}... Both templates need a Spanish entry in STR_ES.
 * English and Spanish both use the singular only for exactly 1 (0 and 2 or more take the plural).
 * @param {number} n The count. @param {string} one Template for n = 1, e.g. '{0} passenger'.
 * @param {string} other Template for any other n, e.g. '{0} passengers'. @param {...*} a Further values for {1}, {2}...
 * @returns {string} for example the templates '{0} day' and '{0} days' give '1 day' for 1 and '3 days' for 3.
 */
function _p(n, one, other, ...a) {
  return _t(n === 1 ? one : other, n, ...a);
}
