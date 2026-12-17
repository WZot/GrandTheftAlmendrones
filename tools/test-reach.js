#!/usr/bin/env node
/* A parked car can be taken from beside its door even when its centre is more than 34 px away (the walker is measured against
   the car's body, not its middle), and still not from far away. The desguace is a yard in a building block, reachable by car. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const r=await E(`(()=>{const G=__G,X=G.X;G.cars.length=0;
    const spr=X.carSprite({t:'alm',col:'#8a4a30',seed:5,rust:3});
    const c=X.parkedEntry(1000,1000,Math.PI/2,spr,{t:'alm',col:'#8a4a30',seed:5,rust:3,fuel:60,brk:0,locked:false,alarm:false});
    G.cars.push(c);
    const near=X.nearestParked({x:1000+30,y:1000-10},34),side=X.nearestParked({x:1000+12+8,y:1000+20},34),far=X.nearestParked({x:1000+60,y:1000},34);
    return JSON.stringify({near:!!near,side:!!side,far:!!far,L:c.L})})()`);
  const j=JSON.parse(r);
  ok(j.near&&j.side,'a walker beside the car body can take it (car length '+j.L+')');
  ok(!j.far,'a walker 60 px away cannot');
  const z=await E(`JSON.stringify({x:__G.X.CHOP_Z.x,y:__G.X.CHOP_Z.y,t:__G.X.tileAt(Math.floor(__G.X.CHOP_Z.x/16),Math.floor(__G.X.CHOP_Z.y/16)),g:__G.X.T.GARAGE})`);
  const q=JSON.parse(z);
  ok(q.t===q.g,'the desguace centre is a drivable garage-floor tile in a building block');
  ok(!(page.errors&&page.errors.length),'no script errors');
  if(fails)process.exitCode=1;
});
