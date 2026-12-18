#!/usr/bin/env node
/* Tourist tours: a tourist at a landmark gets a route of three stops; the car must stop briefly at each sight (a photo and a small fee),
   the last stop pays the rest with a tip, and a tour in progress survives a save. Usage: node tools/test-tour.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  /* spawn tourists until one has a route */
  const r=JSON.parse(await E(`(()=>{const G=__G,X=G.X;let found=null;for(let k=0;k<4000&&!found;k++){X.paradas.forEach(p=>p.q.length=0);X.spawnPax&&X.spawnPax();for(const p of X.paradas)for(const q of p.q)if(q.route)found={from:p.name,route:q.route.map(s=>s.name),fare:q.fare,distinct:new Set([p,...q.route]).size===4}}
    return JSON.stringify(found)})()`));
  ok(r&&r.route.length===3&&r.distinct,'a tourist at a landmark gets a tour of three different stops: '+(r&&r.from+' → '+r.route.join(' → ')));
  /* ride one: stops at each sight */
  await E(`(()=>{const G=__G,X=G.X,P=X.paradas,a=P.find(p=>p.lm),l=P.filter(p=>p.lm&&p!==a);G.S.mode='play';G.S.foot=null;G.cars.length=0;G.me.stall=null;G.me.vx=G.me.vy=0;
    window.__route=[l[0],l[1],l[2]];G.me.pax=[{dest:l[0],fare:100,est:200,t:0,col:'#ffd700',bail:0,rough:0,route:window.__route,leg:0,sights:0,paid:0}];G.S.money=0;G.S.earned=0})()`);
  const at=i=>E(`(()=>{const G=__G,s=__route[${i}];G.me.x=s.x;G.me.y=s.y;G.me.vx=G.me.vy=0})()`);
  await at(0);await page.sleep(1000);
  ok((await E(`__G.me.pax[0].leg`))===0,'one second at the first sight is not enough');
  await page.sleep(1500);
  ok((await E(`__G.me.pax[0].leg`))===1&&(await E(`__G.S.money`))===12,'two seconds at the first sight: a photo, the next stop, and a $12 fee');
  /* driving past the second sight without stopping does not count */
  for(let k=0;k<25;k++){await E(`(()=>{const G=__G,s=__route[1];G.me.x=s.x;G.me.y=s.y;G.me.vx=100;G.me.vy=0})()`);await page.sleep(100)}
  ok((await E(`__G.me.pax[0].leg`))===1,'driving through a sight at speed does not count');
  const mid=JSON.parse(await E(`(()=>{const G=__G,a=JSON.parse(JSON.stringify(G.snapshot()));const p=G.prepareSave(JSON.parse(JSON.stringify(a)));G.loadGame(p);const q=G.me.pax[0];return JSON.stringify({route:!!q.route,leg:q.leg,dest:q.dest===__route[q.leg],paid:q.paid})})()`));
  ok(mid.route&&mid.leg===1&&mid.dest&&mid.paid===12,'a tour in progress survives a save and load ('+JSON.stringify(mid)+')');
  await E(`(()=>{window.__route=__G.me.pax[0].route})()`);
  await at(1);await page.sleep(2500);
  ok((await E(`__G.me.pax[0].leg`))===2,'the second sight');
  const before=await E(`__G.S.money`);await at(2);await page.sleep(800);
  const gain=(await E(`__G.S.money`))-before;
  ok((await E(`__G.me.pax.length`))===0&&gain>=100-24+16,'the last stop pays the rest of the fare and a tip for each photo (+$'+gain+')');
  console.log(fails?fails+' FAILED':'all passed');process.exitCode=fails?1:0;
});
