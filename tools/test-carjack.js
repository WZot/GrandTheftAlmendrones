#!/usr/bin/env node
/* Driven civilian cars can be taken over on foot (driver thrown out, heat), parked motorcycles and horse carts exist, and an
   owner who notices a loitering thief shouts and drives the vehicle away. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const kinds=JSON.parse(await E(`JSON.stringify(__G.cars.filter(c=>c.kind==='parked').map(c=>c.t))`));
  ok(kinds.filter(t=>t==='moto').length>=2&&kinds.includes('cart'),'parked: '+kinds.join(','));
  /* carjack: walker beside a slow driven car */
  const r=await E(`(()=>{const G=__G,X=G.X;G.cars.length=0;
    const c=X.newCar('civ');c.t='lada';c.col='#3366cc';c.x=G.me.x+400;c.y=G.me.y+400;c.a=0;c.vx=40;c.vy=0;c.static=false;
    const spr=X.carSprite({t:'lada',col:'#3366cc',seed:c.seed,rust:0});c.spr=spr;c.L=spr.L;c.W=spr.W;G.cars.push(c);
    G.S.foot={x:c.x+4,y:c.y+14,ph:0,mv:0,stun:0,face:1};G.S.heat=0;
    const near=!!X.nearestDriven(G.S.foot,34);
    const pedsBefore=G.peds.length;
    X.carjack(c);
    return JSON.stringify({near,stolen:!!G.me.stolen,heat:G.S.heat,gone:!G.cars.includes(c),driver:G.peds.length>=pedsBefore,hot:G.S.hotT>0})})()`);
  const j=JSON.parse(r);
  ok(j.near,'a slow driven car is in reach of the walker');
  ok(j.stolen&&j.gone&&j.heat>=1&&j.hot,'carjack: you drive it, it left traffic, heat '+j.heat);
  /* a fast car is not in reach */
  const f=await E(`(()=>{const G=__G,X=G.X;G.cars.length=0;const c=X.newCar('civ');c.t='lada';c.x=G.me.x;c.y=G.me.y;c.vx=180;c.vy=0;c.static=false;const spr=X.carSprite({t:'lada',col:'#3366cc',seed:1,rust:0});c.L=spr.L;c.W=spr.W;G.cars.push(c);return !!X.nearestDriven({x:c.x,y:c.y+10},34)})()`);
  ok(f===false,'a car doing 180 px/s cannot be taken');
  /* owner drives away */
  await E(`(()=>{const G=__G,X=G.X;G.cars.length=0;G.me.stolen=null;G.S.myCar=null;
    const spr=X.carSprite({t:'moto',col:'#aa3322',seed:3,rust:0});
    const c=X.parkedEntry(G.me.x+60,G.me.y,0,spr,{t:'moto',col:'#aa3322',seed:3,rust:0,fuel:50,brk:0,locked:false,alarm:false,owner:true});
    G.cars.push(c);G.S.foot={x:c.x-20,y:c.y,ph:0,mv:0,stun:0,face:1};window.__moto=c;
    const r=Math.random;Math.random=()=>0.1;setTimeout(()=>{Math.random=r},9000)})()`);
  await page.sleep(2600);
  ok(await E(`window.__moto.leave!==undefined||window.__moto.kind==='civ'`),'the owner reacts after the thief loiters');
  await page.sleep(2500);
  ok(await E(`window.__moto.kind==='civ'||!__G.cars.includes(window.__moto)`),'the vehicle left as traffic (or out of the world)');
  ok(!(page.errors&&page.errors.length),'no script errors '+JSON.stringify(page.errors||[]));
  if(fails)process.exitCode=1;
});
