#!/usr/bin/env node
/* Dialogs must scroll with the mouse wheel: the pause menu in a small window (long help text) scrolls when a real wheel
   event is sent over it, and the wheel still zooms the view during play. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const key=c=>E(`window.dispatchEvent(new KeyboardEvent('keydown',{code:'${c}',key:'${c}'}))`);
  const wheel=(x,y,dy)=>page.send('Input.dispatchMouseEvent',{type:'mouseWheel',x,y,deltaX:0,deltaY:dy});
  const z0=await E(`__G.Z!==undefined?__G.Z:0`);
  await key('Escape');await page.sleep(300);
  await key('Digit3');await page.sleep(200);   // the long "How to hustle" text
  const info=await E(`(()=>{const c=document.querySelector('#pause .card'),r=c.getBoundingClientRect();return {h:c.scrollHeight,ch:c.clientHeight,x:r.left+r.width/2,y:r.top+r.height/2,st:c.scrollTop}})()`);
  ok(info.h>info.ch,'the pause card has more content than fits ('+info.h+' > '+info.ch+')');
  await wheel(info.x,info.y,300);await page.sleep(400);
  const after=await E(`document.querySelector('#pause .card').scrollTop`);
  ok(after>info.st,'a mouse wheel over the pause menu scrolls it ('+info.st+' -> '+after+')');
  await key('Escape');await page.sleep(200);
  const zb=await E(`document.getElementById('zTxt')?document.getElementById('zTxt').textContent:''`);
  await wheel(500,300,200);await page.sleep(300);
  const za=await E(`document.getElementById('zTxt')?document.getElementById('zTxt').textContent:''`);
  ok(za!==zb,'the wheel still zooms during play ('+zb+' -> '+za+')');
  if(fails)process.exitCode=1;
});
