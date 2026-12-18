#!/usr/bin/env node
/* The comparsa: on an evening it starts on the road near the player, the float and a conga line of dancers move east at a walking pace,
   traffic stops behind it, a taxi that follows the float slowly is tipped, a honk makes the dancers cheer, and it ends cleanly.
   Usage: node tools/test-carnival.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e),J=async e=>JSON.parse(await E(`JSON.stringify(${e})`));
  await E(`(()=>{const G=__G,S=G.S;S.mode='play';S.foot=null;G.cars.length=0;S.newsTimer=1e9;S.spawnT=1e9;S.heat=0;S.carn=null;S.apagonCd=1e9;S.clock=((19-S.startHour+24)%24)*15;G.me.x=1500;G.me.y=1500;G.me.vx=G.me.vy=0})()`);
  await E(`__G.startCarnival()`);
  const c0=await J(`(()=>{const c=__G.S.carn;return {n:c.dancers.length,fx:c.fl.x,fy:c.fl.y,west:__G.me.x-c.fl.x,float:__G.cars.some(k=>k.float)}})()`);
  ok(c0.float&&c0.n===12,'a float and twelve dancers appear');
  ok(c0.west>550&&c0.west<750,'it starts west of the player ('+Math.round(c0.west)+' px)');
  await E(`(()=>{const G=__G;G.me.vx=G.me.vy=0})()`);
  await page.sleep(3000);
  const c1=await J(`(()=>{const c=__G.S.carn;return {fx:c.fl.x,fy:c.fl.y,d:c.dancers.map(p=>[Math.round(p.x),Math.round(p.y)])}})()`);
  ok(Math.abs((c1.fx-c0.fx)-66)<14&&Math.abs(c1.fy-c0.fy)<1,'the float moves east at 22 px/s along the road ('+Math.round(c1.fx-c0.fx)+' px in 3 s)');
  ok(c1.d.every(([x,y])=>x<c1.fx&&Math.abs(y-c1.fy)<14),'the dancers follow behind it in the street');
  /* tagging along pays */
  await E(`(()=>{const G=__G,c=G.S.carn;G.me.x=c.fl.x-60;G.me.y=c.fl.y+3;G.me.vx=G.me.vy=0;G.S.money=0;c.tip=0.1;c.join=0})()`);
  for(let k=0;k<12;k++){await E(`(()=>{const G=__G,c=G.S.carn;G.me.x=c.fl.x-60;G.me.y=c.fl.y+3;G.me.vx=G.me.vy=0})()`);await page.sleep(400)}
  ok((await E(`__G.S.money`))>=4,'following the float slowly earns tips ($'+await E(`Math.round(__G.S.money)`)+')');
  /* a honk */
  await E(`(()=>{const G=__G,c=G.S.carn;c.honkCd=0;G.S.money=0})()`);
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyH',key:'h',bubbles:true}))`);
  await page.sleep(200);
  ok((await E(`__G.S.money`))>=2,'a honk near the dancers makes them cheer and toss pesos');
  /* joined after 20 s: reputation */
  await E(`(()=>{const G=__G,c=G.S.carn;c.join=19.9;G.S.rep=0})()`);
  for(let k=0;k<6;k++){await E(`(()=>{const G=__G,c=G.S.carn;G.me.x=c.fl.x-60;G.me.y=c.fl.y+3;G.me.vx=G.me.vy=0})()`);await page.sleep(300)}
  ok((await E(`__G.S.rep`))>=1,'after a while with the comparsa the street gives reputation');
  /* it ends */
  await E(`(()=>{const G=__G,c=G.S.carn;c.fl.x=c.x0+1800})()`);
  await page.sleep(500);
  ok(!(await E(`!!__G.S.carn`))&&!(await E(`__G.cars.some(k=>k.float&&!k.dead)`)),'at the end of the street the comparsa is gone');
  ok(!(await E(`__G.peds.some(p=>p.par)`)),'and so are the dancers');
  /* only in the evening */
  await E(`(()=>{const S=__G.S;S.carn=null;S.carnCd=0;S.clock=((10-S.startHour+24)%24)*15})()`);
  await page.sleep(1500);
  ok(!(await E(`!!__G.S.carn`)),'no comparsa in the morning');
  process.exit(fails?1:0);
});
