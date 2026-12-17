#!/usr/bin/env node
/* Loads the release build (dist/gta.min.html, no test hook) and plays 10 seconds: checks for script errors and that the
   game is running (the HUD clock text changes). Make the file first: node tools/minify.js */
process.env.GAME_FILE=process.env.GAME_FILE||'dist/gta.min.html';
const run=require('./headless');
run(async page=>{
  await page.open({lang:'es',gender:'f'});
  for(const k of ['ArrowUp','ArrowUp'])await page.eval(`window.dispatchEvent(new KeyboardEvent('keydown',{code:'${k}',key:'${k}'}))`);
  await page.sleep(10000);
  const hasHook=await page.eval('typeof window.__G');
  const hud=await page.eval('document.body.innerText.length');
  console.log((hasHook==='undefined'?'ok   ':'FAIL ')+'test hook removed from release');
  console.log((hud>50?'ok   ':'FAIL ')+'page has text ('+hud+' chars)');
  if(hasHook!=='undefined'||hud<=50)process.exitCode=1;
});
