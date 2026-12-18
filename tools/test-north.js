#!/usr/bin/env node
/* The northern city rows (NB block rows added at the top): the landmarks moved with the old city, saves from before the move are
   migrated, a stolen car can be repaired, painted, given a permit and re-registered at the garage, and a crash of the parked car
   with a cop does not make a walking player wanted. Usage: node tools/test-north.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  /* map: the garage, chop shop and gas stations still stand on their own tiles; every pickup point is on a sidewalk */
  const m=JSON.parse(await E(`(()=>{const G=__G,X=G.X,t=z=>G.tileAt(Math.floor(z.x/16),Math.floor(z.y/16));
    return JSON.stringify({g:t(X.GARAGE_Z)===G.T.GARAGE,c:t(X.CHOP_Z)===G.T.GARAGE,gas:X.GAS_Z.every(z=>G.tileAt(Math.floor(z.x/16),Math.floor(z.y/16)+0)>=0&&[G.T.GAS,G.T.PUMP].includes(t(z))||t(z)===G.T.GAS),
      stops:X.paradas.every(p=>G.tileAt(p.tx,p.ty)===G.T.SIDE),ids:X.paradas.every((p,i)=>p.id===i),north:X.paradas.filter(p=>p.ty<3*14).length,H:G.world.height})})()`));
  ok(m.g&&m.c,'garage and chop shop stand on garage tiles');
  ok(m.stops&&m.ids,'every pickup point is on a sidewalk and ids run 0..n');
  ok(m.north>5,'the northern rows have pickup points ('+m.north+')');
  /* old saves: version 1 positions move south by NB*P*TS = 672 px */
  const sv=JSON.parse(await E(`(()=>{const G=__G;G.me.x=900;G.me.y=1500;G.S.wps=[{x:50,y:60,label:'w'}];const a=JSON.parse(JSON.stringify(G.snapshot()));a.v=1;
    const p=G.prepareSave(a);return JSON.stringify({v:p.v,y:p.me.y,w:p.wps[0].y})})()`));
  ok(sv.v===2&&sv.y===1500+672&&sv.w===60+672,'a version 1 save is moved south ('+JSON.stringify(sv)+')');
  /* garage with a stolen car */
  await E(`(()=>{const G=__G;G.cars.length=0;G.S.mode='play';G.S.money=1000;G.S.permit=0;const spr=G.X.carSprite({t:'lada',col:'#3366cc',seed:3,rust:0});
    const c=G.X.parkedEntry(G.me.x+30,G.me.y,0,spr,{t:'lada',col:'#3366cc',seed:3,rust:0,fuel:70,brk:0,locked:false});G.cars.push(c);G.me.x=c.x;G.me.y=c.y;G.S.foot=null;G.X.stealCar(c);G.me.brk=5})()`);
  const ids=JSON.parse(await E(`JSON.stringify(__G.X.shopRows().map(r=>r.id))`));
  ok(['repair','fuel','permit','paint1','reg','st_store'].every(i=>ids.includes(i)),'a stolen car can be repaired, fuelled, painted, re-registered and stored');
  ok(!ids.includes('wheel')&&!ids.some(i=>(i||'').startsWith('eng_')),'engines and parts are hidden for a stolen car');
  await E(`__G.S.hotT=50;__G.buy('paint1')`);
  ok(await E(`__G.me.stolen.col==='#5ec4b6'&&__G.me.color!=='#5ec4b6'`),'paint changes the stolen car, not your own colour');
  await E(`__G.buy('permit')`);
  ok(await E(`__G.S.permit>200`),'a taxi permit can be bought');
  await E(`__G.buy('repair')`);
  ok(await E(`__G.me.brk===0`),'the stolen car can be repaired');
  const money=await E(`__G.S.money`);await E(`__G.buy('reg')`);
  ok(await E(`__G.S.hotT===0&&__G.me.stolen`)&&(await E(`__G.S.money`))===money-100,'re-registering cools the car for $100');
  ok((await E(`__G.X.shopRows().find(r=>r.id==='reg').dis`)),'a car that is not hot needs no papers');
  /* a cop crashing into the parked car does not make a walking player wanted */
  const heat=async foot=>{await E(`(()=>{const G=__G,X=G.X;G.S.mode='play';G.cars.length=0;G.S.heat=0;G.me.hitCD=0;G.me.vx=G.me.vy=0;G.me.a=0;G.S.foot=${foot?'{x:G.me.x+500,y:G.me.y,ph:0,mv:0,stun:0,face:1}':'null'};
    const c=X.newCar('cop');c.state='patrol';c.x=G.me.x+16;c.y=G.me.y;c.a=Math.PI;c.vx=-260;c.vy=0;G.cars.push(c)})()`);
    await page.sleep(300);return await E(`__G.S.heat`)};
  const hf=await heat(true),hd=await heat(false);
  ok(hf===0,'crash with a cop while walking: no heat ('+hf+')');
  ok(hd>0,'the same crash while driving does raise heat ('+hd+')');
  console.log(fails?fails+' FAILED':'all passed');
  process.exitCode=fails?1:0;
});
