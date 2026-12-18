#!/usr/bin/env node
/* Passers-by shout lines that fit what they see: a wrecked engine, a stalled car, a horse carriage, a blackout, a full car.
   Usage: node tools/test-heckle.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const lines=async(setup,n=60)=>JSON.parse(await E(`(()=>{const G=__G,S=G.S;S.mode='play';S.foot=null;G.me.stolen=null;G.me.pax.length=0;S.heat=0;S.apagonT=0;S.hotT=0;G.me.brk=0;G.me.fuel=90;G.me.stall=0;${setup};const out=new Set();for(let i=0;i<${n};i++){G.peds.length=0;const p=G.X.spawnPed(G.me.x+60,G.me.y);S.lastHeck=null;G.heckle();const t=G.fx&&0;out.add(S.lastHeck)}return JSON.stringify([...out])})()`));
  const H=await E(`JSON.stringify(__G.X.HECKLE)`).then(JSON.parse).catch(()=>null);
  ok(H&&Object.keys(H).length>=13,'there are situational lines ('+(H?Object.keys(H).length:0)+' groups)');
  const bad=await lines(`G.me.brk=80`);
  ok(bad.some(l=>H.bad.includes(l)),'a wrecked engine draws comments about the engine');
  const good=await lines(`G.me.brk=2`);
  ok(good.some(l=>H.good.includes(l))&&!good.some(l=>H.bad.includes(l)),'a healthy engine draws praise, not mockery');
  ok((await lines(`G.me.stall=1`)).some(l=>H.stall.includes(l)),'a stalled car draws "push!" lines');
  ok((await lines(`S.apagonT=50`)).some(l=>H.dark.includes(l)),'a blackout draws dark lines');
  ok((await lines(`for(let i=0;i<6;i++)G.me.pax.push({dest:G.paradas[0],t:0})`)).some(l=>H.full.includes(l)),'a full car draws "packed" lines');
  ok((await lines(`G.me.brk=80`,60)).length>=4,'there is variety (several different lines)');
  process.exit(fails?1:0);
});
