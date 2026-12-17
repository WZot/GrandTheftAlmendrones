let LANG = 'en';
try {
  LANG = localStorage.getItem('gta_lang') === 'es' ? 'es' : 'en';
} catch (e) {}
/* i18n core: call _t(template, arg0, arg1) with an English template that has {0} and {1} placeholders. In Spanish the template is looked up in STR_ES
   (missing entries fall back to the English template, which the old layer below still translates by pieces). */
const STR_ES = {};
function _t(k, ...a) {
  let s = (LANG === 'es' && STR_ES[k]) || k;
  if (FEM()) {
    const g = GV.get(s);
    if (g !== undefined) s = g;
  }
  return a.length ? s.replace(/\{(\d+)\}/g, (m, i) => (+i < a.length ? a[+i] : m)) : s;
}
