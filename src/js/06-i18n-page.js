// Page translation layer: translates text that reaches the page or canvas without going through _t() (HTML text nodes,
// title attributes, canvas fillText/strokeText) using STR_ES and the gender table GV, and runs the language switcher.
// Depends on: LANG, FEM, _t, STR_ES (04-i18n-core.js), I18N_PAIRS, I18N_FULL (01), GV (03), S (12-state.js, in setLang).
// Called from: 35-character.js (retranslate), 36-main.js (i18nInit), 14-ai-cars.js (tr).

const I18N = {m: new Map(I18N_PAIRS)}; /* old pair table, kept only to fill STR_ES below */
I18N_PAIRS.forEach(([a, b]) => {
  if (!(a in STR_ES)) STR_ES[a] = b;
});
for (const a in I18N_FULL)
  if (!(a in STR_ES)) STR_ES[a] = I18N_FULL[a]; /* old pairs now count as whole-string entries */
// Cache of tr() results, keyed by language + gender + source text. Cleared when it passes 5000 entries or the language changes.
const trMemo = new Map();
/* Whole-string lookup for text that reaches the page in pieces: exact, then without a "3. " menu number, then with
   numbers turned into {0}, {1}... so that "Cash $900" finds the entry "Cash ${0}". */
/**
 * Looks up Spanish text for a string that may carry a menu number or numbers of its own.
 * Tries: the exact string, the string without a leading "3. ", the string with numbers replaced by {0}, {1}..., and
 * finally a split at the first number (translates the part before it and keeps the rest).
 * @param {string} t Text as it appears on the page.
 * @returns {string|undefined} Spanish text, or undefined when nothing matches.
 * Uses/changes: reads STR_ES.
 */
function trExact(t) {
  let o = STR_ES[t];
  if (o !== undefined) return o;
  const m = /^(\d+\. )([\s\S]*)$/.exec(t);
  if (m) {
    const r = trExact(m[2]);
    return r === undefined ? undefined : m[1] + r;
  }
  const nums = [],
    key = t.replace(/\d+(?:[.,:]\d+)*/g, x => {
      nums.push(x);
      return '{' + (nums.length - 1) + '}';
    });
  if (nums.length) {
    o = STR_ES[key];
    if (o !== undefined) return o.replace(/\{(\d+)\}/g, (q, i) => nums[+i] ?? q);
  }
  const b = /^(.+?)(\s+[$×(+]?\d[\s\S]*)$/.exec(t);
  if (b) {
    const r = trExact(b[1]);
    if (r !== undefined) return r + b[2];
  }
}
/**
 * Translates any page or canvas text for the current language and gender. Spanish goes through trExact(); if the
 * player is female the result also goes through the GV gender table. Text with no match comes back unchanged
 * (and is reported to window.__AUDIT when that set exists).
 * @param {string} s Source text, usually English.
 * @returns {string} The translated text, or s itself when nothing applies.
 * Uses/changes: reads LANG, FEM(), STR_ES, GV; reads and writes trMemo.
 */
function tr(s) {
  const f = FEM();
  if ((LANG !== 'es' && !f) || !s) return s;
  const mk = LANG + (f ? 'f' : 'm') + s;
  let r = trMemo.get(mk);
  if (r !== undefined) return r;
  r = s;
  if (LANG === 'es') {
    const t = s.trim(),
      o = trExact(s) ?? trExact(t);
    if (o !== undefined) r = s.replace(t, () => o);
    else if (window.__AUDIT && /[A-Za-z]{3,}/.test(t.replace(/<[^>]+>/g, ' '))) window.__AUDIT.add(t);
  }
  if (f) {
    const t2 = r.trim(),
      g = GV.get(t2);
    if (g !== undefined) r = r.replace(t2, () => g);
  }
  if (trMemo.size > 5000) trMemo.clear();
  trMemo.set(mk, r);
  return r;
}
/**
 * Re-applies translation to the whole page after language or character gender changed: first restores the original
 * text (undo pass), then translates again if Spanish or a female character is active.
 * Uses/changes: clears trMemo; rewrites text nodes and title attributes under document.body.
 */
function retranslate() {
  trMemo.clear();
  i18nWalk(document.body, true);
  if (LANG === 'es' || FEM()) i18nWalk(document.body);
}
/**
 * Translates one text node in place. Remembers the original in n._en and the translation in n._es so the change can be
 * undone and so an already translated node is skipped.
 * @param {Text} n
 */
function trNode(n) {
  const d = n.data;
  if (n._es !== undefined && d === n._es) return;
  const r = tr(d);
  if (r !== d) {
    n._en = d;
    n._es = r;
    n.data = r;
  } else n._es = undefined;
}
/**
 * Same as trNode but for an element's title attribute (originals kept in el._ten, translation in el._tes).
 * @param {Element} el
 */
function trAttr(el) {
  const v = el.getAttribute('title');
  if (v === null) return;
  if (el._tes !== undefined && v === el._tes) return;
  const r = tr(v);
  if (r !== v) {
    el._ten = v;
    el._tes = r;
    el.setAttribute('title', r);
  } else el._tes = undefined;
}
/**
 * Visits a node and everything below it, translating text nodes and title attributes (or undoing that).
 * Skips SCRIPT and STYLE content.
 * @param {Node} root Text node or element to start from.
 * @param {boolean} [undo] When true, restores the original English text instead of translating.
 */
function i18nWalk(root, undo) {
  if (root.nodeType === 3) {
    undo ? unNode(root) : trNode(root);
    return;
  }
  if (root.nodeType !== 1) return;
  const tg = root.tagName;
  if (tg === 'SCRIPT' || tg === 'STYLE') return;
  const visit = n => {
    if (n.nodeType === 3) {
      const p = n.parentNode && n.parentNode.tagName;
      if (p !== 'SCRIPT' && p !== 'STYLE') undo ? unNode(n) : trNode(n);
    } else if (n.hasAttribute && n.hasAttribute('title')) undo ? unAttr(n) : trAttr(n);
  };
  visit(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n;
  while ((n = w.nextNode())) visit(n);
}
/**
 * Restores a text node's original text, but only if nobody has changed it since trNode translated it.
 * @param {Text} n
 */
function unNode(n) {
  if (n._es !== undefined && n.data === n._es) n.data = n._en;
  n._es = undefined;
}
/**
 * Restores an element's original title attribute, but only if it still holds the text trAttr wrote.
 * @param {Element} el
 */
function unAttr(el) {
  if (el._tes !== undefined && el.getAttribute('title') === el._tes) el.setAttribute('title', el._ten);
  el._tes = undefined;
}
// Watches the page for new or changed text and titles and translates them as they appear (active only in Spanish or with a female character).
// takeRecords() at the end drops the notifications caused by our own edits.
const i18nObs = new MutationObserver(recs => {
  if (LANG !== 'es' && !FEM()) return;
  for (const m of recs) {
    if (m.type === 'childList') m.addedNodes.forEach(n => i18nWalk(n));
    else if (m.type === 'characterData') trNode(m.target);
    else if (m.type === 'attributes') trAttr(m.target);
  }
  i18nObs.takeRecords();
});
// Wraps canvas fillText/strokeText so text drawn on the game canvas is translated by tr() too.
// This replaces methods on CanvasRenderingContext2D.prototype for the whole page.
{
  const P = CanvasRenderingContext2D.prototype,
    ft = P.fillText,
    st = P.strokeText;
  P.fillText = function (t, x, y, w) {
    return ft.call(this, (LANG === 'es' || FEM()) && typeof t === 'string' ? tr(t) : t, x, y, w);
  };
  P.strokeText = function (t, x, y, w) {
    return st.call(this, (LANG === 'es' || FEM()) && typeof t === 'string' ? tr(t) : t, x, y, w);
  };
}
// SVG markup for the language buttons: FLAG_EN is the flag on the English button, FLAG_CU is the Cuban flag.
const FLAG_EN =
  '<svg viewBox="0 0 60 30" width="24" height="12"><rect width="60" height="30" fill="#012169"/><path d="M0,0 60,30M60,0 0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 60,30M60,0 0,30" stroke="#C8102E" stroke-width="2"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></svg>';
const FLAG_CU =
  '<svg viewBox="0 0 30 18" width="24" height="14.4"><rect width="30" height="18" fill="#fff"/><g fill="#002a8f"><rect y="0" width="30" height="3.6"/><rect y="7.2" width="30" height="3.6"/><rect y="14.4" width="30" height="3.6"/></g><path d="M0,0 15.6,9 0,18Z" fill="#cf142b"/><path d="M7.20,4.80 L8.14,7.71 L11.19,7.70 L8.72,9.49 L9.67,12.40 L7.20,10.60 L4.73,12.40 L5.68,9.49 L3.21,7.70 L6.26,7.71Z" fill="#fff"/></svg>';
/**
 * Fills every .langsw element with the English and Español buttons and marks the active one. Buttons call setLang().
 * Uses/changes: reads LANG; sets innerHTML and onclick on the .langsw elements.
 */
function buildLang() {
  document.querySelectorAll('.langsw').forEach(el => {
    el.dataset.l = LANG;
    el.innerHTML = _t(
      '<button class="lbtn{0}" data-l="en" title="English">{1}<span>English</span></button><button class="lbtn{2}" data-l="es" title="Español (Cuba)">{3}<span>Español</span></button>',
      LANG === 'en' ? ' on' : '',
      FLAG_EN,
      LANG === 'es' ? ' on' : '',
      FLAG_CU
    );
    el.querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        setLang(b.dataset.l);
        b.blur();
      };
    });
  });
}
/**
 * Translates static HTML: each element with a data-i18n attribute gets _t(attribute) as its innerHTML
 * (the attribute holds the English template).
 */
function i18nStatic() {
  document.querySelectorAll('[data-i18n]').forEach(e => {
    const k = e.getAttribute('data-i18n'),
      v = _t(k);
    if (e.innerHTML !== v) e.innerHTML = v;
  });
} /* static HTML: data-i18n holds the English template */
/**
 * Switches language: stores it in localStorage, updates the page, and redraws the pause or rivals screen if open.
 * @param {string} l 'en' or 'es'. Does nothing if it is already the current language.
 * Uses/changes: writes LANG, trMemo, document.documentElement.lang; reads S.mode; calls pauseStats and renderRivals.
 */
function setLang(l) {
  if (l === LANG) return;
  LANG = l;
  try {
    localStorage.setItem('gta_lang', l);
  } catch (e) {}
  trMemo.clear();
  document.documentElement.lang = l;
  i18nStatic();
  retranslate();
  buildLang();
  try {
    if (S.mode === 'paused') pauseStats();
    if (S.mode === 'rivals') renderRivals();
  } catch (e) {}
}
/**
 * Start-up: sets the page language, translates static HTML and the current page, builds the language buttons and
 * starts the MutationObserver. Called once from 36-main.js.
 * Uses/changes: reads LANG; starts i18nObs on document.body.
 */
function i18nInit() {
  document.documentElement.lang = LANG;
  i18nStatic();
  buildLang();
  if (LANG === 'es' || FEM()) i18nWalk(document.body);
  i18nObs.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['title']
  });
}
