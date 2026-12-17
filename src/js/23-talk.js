/* ==================== talk modal ==================== */
// Dialog box used by NPCs, the chop shop and romance. Also sets up default S fields for missions.
// Depends on: S, the #talk DOM elements.
// Called from: 18-theft.js, 25-npcs.js, 27-romance.js (showTalk), 34-input.js (closeTalk).
S.mpts = [];
S.done = {};
S.buff = 0;
S.treat = 0;
S.missionPay = 0;
S.mission = null;
S.blackout = false;
// animals: list of animal entities (filled and used by 26-animals.js)
const animals = [];
/**
 * Opens the dialog box with a name, HTML text and numbered buttons. Sets S.mode to "talk". A button's fn runs on click and the dialog closes afterwards unless fn returns "keep".
 * @param {string} name - title
 * @param {string} text - body as HTML
 * @param {Array<{label:string,fn?:Function,dis?:boolean,pink?:boolean}>} btns - buttons; dis disables, pink styles
 * Uses/changes: S.mode, DOM (#talk, #tkName, #tkText, #tkBtns)
 */
function showTalk(name, text, btns) {
  S.mode = 'talk';
  $('tkName').textContent = name;
  $('tkText').innerHTML = gloss(text);
  const b = $('tkBtns');
  b.innerHTML = '';
  btns.forEach((x, i) => {
    const e = document.createElement('button');
    e.className = 'btn' + (x.pink ? ' pink' : '');
    e.innerHTML = i + 1 + '. ' + gloss(x.label);
    e.disabled = !!x.dis;
    e.onclick = () => {
      if (x.dis) return;
      const r = x.fn && x.fn();
      if (r !== 'keep') closeTalk();
    };
    b.appendChild(e);
  });
  $('talk').classList.remove('hidden');
}
/**
 * Hides the dialog and returns S.mode to "play" if it was "talk".
 * Uses/changes: S.mode, DOM
 */
function closeTalk() {
  $('talk').classList.add('hidden');
  if (S.mode === 'talk') S.mode = 'play';
}
