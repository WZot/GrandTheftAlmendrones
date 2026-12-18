#!/usr/bin/env node
/* The credit and licence are in an About dialog (a modal on the title screen, the fifth tab in the pause menu), not on the title card; Esc and Enter close it first. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.goto(require('path').resolve(process.env.GAME_FILE||__dirname+'/../gta.html').replace(/^/,'file://'));
  const E=e=>page.eval(e),key=async(k,c,v)=>{await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:c,windowsVirtualKeyCode:v});await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code:c,windowsVirtualKeyCode:v});await page.sleep(200)};
  const open=()=>E(`!document.getElementById('about').classList.contains('hidden')`);
  ok(await E(`!document.querySelector('#title .card').textContent.includes('GPL')&&!document.querySelector('#title .card').textContent.includes('Copyright')`),'the title card no longer shows the credit or licence');
  await E(`document.getElementById('aboutTitle').click()`);
  ok(await open()&&await E(`document.getElementById('about').textContent.includes('Copyright © 2026 Espen Ottersen')&&document.getElementById('about').textContent.includes('GPL-3.0')`),'About on the title screen shows the credit and the licence');
  await key('Enter','Enter',13);
  ok(!(await open())&&(await E(`__G.S.mode`))==='title','Enter closes About and does not start the game');
  await E(`document.getElementById('startBtn').click()`);await page.sleep(300);await E(`document.querySelector('[data-g=m]').click();document.getElementById('chOk').click()`);await page.sleep(900);
  await key('Escape','Escape',27);
  ok((await E(`__G.S.mode`))==='paused','Esc pauses');
  await key('Digit5','Digit5',53);
  ok(await E(`!document.getElementById('pt-about').classList.contains('hidden')&&document.getElementById('pt-about').textContent.includes('Copyright © 2026 Espen Ottersen')&&document.getElementById('pt-about').textContent.includes('GPL-3.0')`),'key 5 shows the About tab in the pause menu, with the credit and the licence');
  await key('ArrowRight','ArrowRight',39);
  ok(await E(`!document.getElementById('pt-stats').classList.contains('hidden')`),'the right arrow wraps from About to Stats');
  await E(`__G.setLang?__G.setLang('es'):0`);
  console.log(fails?fails+' FAILED':'all passed');process.exitCode=fails?1:0;
});
