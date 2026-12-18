#!/usr/bin/env node
/* The apagón: a night power cut. Only at night it can start; it lasts 70-110 s, traffic slows, fares pay 30% more, and it ends by itself.
   The lit city (lamps, windows, generators) and the blackout render without errors.
   Usage: node tools/test-apagon.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  await E(`(()=>{const G=__G,S=G.S;S.mode='play';S.foot=null;G.cars.length=0;S.newsTimer=1e9;S.spawnT=1e9;S.heat=0;S.apagonT=0;S.apagonCd=0;S.clock=((12-S.startHour+24)%24)*15})()`);
  await page.sleep(1500);
  ok((await E(`__G.S.apagonT||0`))===0,'no apagón in daylight');
  await E(`(()=>{const S=__G.S;S.clock=((23-S.startHour+24)%24)*15})()`);
  await page.sleep(1200);
  const lights=await E(`(()=>{const L=__G.cityLights();return JSON.stringify({l:L.lamps.length,w:L.wins.length,g:L.gens.length})})()`).catch(()=>null);
  ok(lights&&JSON.parse(lights).l>50,'the city has street lamps at night '+lights);
  await E(`__G.startApagon()`);
  const t=await E(`__G.S.apagonT`);
  ok(t>=70&&t<=110,'it lasts 70-110 s ('+Math.round(t)+')');
  ok(await E(`__G.blackoutOn()`),'the blackout is on');
  await page.sleep(1500);
  ok(!(await E(`!!window.__err`)),'it renders in the dark');
  await E(`(()=>{__G.S.apagonT=0.5})()`);
  await page.sleep(1500);
  ok(!(await E(`__G.blackoutOn()`)),'and the lights come back');
  process.exit(fails?1:0);
});
