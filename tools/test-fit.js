#!/usr/bin/env node
/* The game board fills the whole browser window: on a very wide or very tall window the stage and canvas grow to cover it. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  for(const [w,h] of [[1900,700],[700,1000],[1100,633]]){
    await page.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
    await page.sleep(500);
    const r=await page.eval(`(()=>{const r=document.getElementById('stage').getBoundingClientRect(),c=document.getElementById('cv');return {w:r.width,h:r.height,l:r.left,t:r.top,cw:c.width,ch:c.height}})()`);
    ok(Math.abs(r.w-w)<=2&&Math.abs(r.h-h)<=2&&Math.abs(r.l)<=2&&Math.abs(r.t)<=2,w+'x'+h+': the stage covers the window ('+Math.round(r.w)+'x'+Math.round(r.h)+')');
    ok(Math.abs(r.cw/r.ch-w/h)<0.03,w+'x'+h+': the canvas has the window\'s aspect ratio ('+r.cw+'x'+r.ch+')');
  }
  if(fails)process.exitCode=1;
});
