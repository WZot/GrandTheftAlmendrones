/* ==================== talk modal ==================== */
S.mpts = [];
S.done = {};
S.buff = 0;
S.missionPay = 0;
S.mission = null;
S.blackout = false;
const animals = [];
function showTalk(name, text, btns) {
  S.mode = 'talk';
  $('tkName').textContent = name;
  $('tkText').innerHTML = text;
  const b = $('tkBtns');
  b.innerHTML = '';
  btns.forEach((x, i) => {
    const e = document.createElement('button');
    e.className = 'btn' + (x.pink ? ' pink' : '');
    e.innerHTML = i + 1 + '. ' + x.label;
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
function closeTalk() {
  $('talk').classList.add('hidden');
  if (S.mode === 'talk') S.mode = 'play';
}
