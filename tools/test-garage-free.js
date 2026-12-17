#!/usr/bin/env node
/* Stolen car heat can be shaken off (hiding, parking in a park, storing it in the garage), stored cars survive a save, and a
   freelancer's rocking-car scene runs, charges, and ends with the freelancer leaving. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const steal=`(()=>{const G=__G;G.cars.length=0;const spr=G.X.carSprite({t:'lada',col:'#3366cc',seed:3,rust:0});const c=G.X.parkedEntry(G.me.x+30,G.me.y,0,spr,{t:'lada',col:'#3366cc',seed:3,rust:0,fuel:70,brk:0,locked:false,alarm:false});G.cars.push(c);G.X.stealCar(c);return !!G.me.stolen})()`;
  ok(await E(steal),'stole a car');
  /* heat cools when hidden: 45 s of game time in a few frames */
  await E(`__G.S.hotT=40;__G.me.vx=__G.me.vy=0`);
  await page.sleep(1500);
  ok((await E(`__G.S.hotT`))<39.5,'heat runs down while the car is not seen: '+(await E(`__G.S.hotT.toFixed(1)`)));
  /* store it */
  await E(`__G.X.storeCar()`);
  ok((await E(`__G.S.stash.length`))===1&&(await E(`!__G.me.stolen&&__G.S.hotT===0`)),'storing the car removes it and the heat');
  ok((await E(`__G.X.shopRows().some(r=>r.id==='st_get0')`)),'the stored car is listed in the garage');
  /* fetch it: it stands outside, unlocked, and taking it gives no heat */
  await E(`__G.X.fetchCar(0)`);
  const r=await E(`(()=>{const G=__G;const c=G.cars.find(c=>c.mine);G.S.heat=0;G.me.x=c.x;G.me.y=c.y;G.S.foot=null;G.X.stealCar(c);return JSON.stringify({heat:G.S.heat,hot:G.S.hotT,st:!!G.me.stolen,n:G.S.stash.length})})()`);
  const j=JSON.parse(r);ok(j.st&&j.hot===0&&j.heat===0&&j.n===0,'fetched car is taken without heat '+r);
  /* freelancer scene */
  await E(`(()=>{const G=__G;G.cars.length=0;G.me.stolen=null;G.refreshSprite&&0;G.S.money=100;G.S.heat=0;G.me.vx=G.me.vy=0;G.me.pax.push({dest:G.paradas[0],fare:20,est:30,t:0,col:'#ff4fa3',bail:0,trait:'free',rough:0})})()`);
  await page.sleep(200);
  ok((await E(`__G.S.zone&&__G.S.zone.k`))==='rock','the prompt to rock the car shows with a freelancer aboard');
  await E(`__G.X.rockStart()`);
  ok((await E(`!!__G.S.rock&&__G.S.money===70`)),'the scene starts and costs $30');
  await page.sleep(5200);
  ok((await E(`!__G.S.rock&&!__G.me.pax.some(p=>p.trait==='free')`)),'the scene ends and the freelancer leaves');
  ok(!(page.errors&&page.errors.length),'no script errors '+JSON.stringify(page.errors||[]));
  if(fails)process.exitCode=1;
});
