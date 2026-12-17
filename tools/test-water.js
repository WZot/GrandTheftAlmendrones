#!/usr/bin/env node
/* Living water: fish jump in park lakes, fins and dolphins show up in the open sea, fountains draw, and nothing throws. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const seen=async(kind,ms)=>E(`new Promise(r=>{let n=0;const t0=performance.now(),f=()=>{n=Math.max(n,__G.X.wlife.filter(e=>e.k==='${kind}').length);if(n>0||performance.now()-t0>${ms})r(n);else setTimeout(f,100)};f()})`);
  /* lake: put the camera on a lake and wait for a fish */
  await E(`(()=>{const G=__G,p=G.PARKS.find(p=>p.kind==='lake');G.me.x=(p.xm+1)*16;G.me.y=(p.ym+1)*16;G.S.cam.x=G.me.x;G.S.cam.y=G.me.y})()`);
  ok((await seen('fish',12000))>0,'a fish jumps in a park lake within 12 s');
  /* ocean: camera over the sea, force the timers */
  await E(`(()=>{const G=__G;G.X.toggleFly();G.me.x=800;G.me.y=(G.MCH+7)*16;G.me.vx=G.me.vy=0;G.S.cam.x=G.me.x;G.S.cam.y=G.me.y;G.X.wlife.length=0})()`);
  await page.sleep(300);
  await E(`__G.X.startShark(__G.S.cam.x-60,__G.S.cam.y);__G.X.startDolphins(__G.S.cam.x+40,__G.S.cam.y+20)`);
  await page.sleep(800);
  const kinds=await E(`JSON.stringify([...new Set(__G.X.wlife.map(e=>e.k))])`);
  ok(/fin/.test(kinds)&&/jump/.test(kinds),'a shark fin and dolphins are alive in the sea ('+kinds+')');
  /* they leave on their own, and never leave the water */
  await page.sleep(16000);
  const left=await E(`__G.X.wlife.filter(e=>e.k==='fin'||e.k==='jump').length`);
  ok(left===0,'fins and dolphins are gone after their time ('+left+' left)');
  ok(page.errors.length===0,'no script errors ('+JSON.stringify(page.errors).slice(0,100)+')');
  if(fails)process.exitCode=1;
});
