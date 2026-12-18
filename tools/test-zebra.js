#!/usr/bin/env node
/* Cars stop for the walking player on a zebra crossing or on the road, and do not give up and drive through them. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  ok(await E(`__G.X.nearZebra(700,441)&&!__G.X.nearZebra(700,360)`),'zebra detection: on a crossing yes, mid-block no');
  for(const [name,dist] of [['on the road',90],['at a crossing',110]]){
    let worst=1e9,stopped=0;
    for(let trial=0;trial<5;trial++){
      await E(`(()=>{const G=__G,X=G.X;G.cars.length=0;const c=X.newCar('civ');c.rude=false;c.t='lada';c.col='#3366cc';
        const spr=X.carSprite({t:'lada',col:'#3366cc',seed:c.seed,rust:0});c.spr=spr;c.L=spr.L;c.W=spr.W;
        let ok=false;for(let k=0;k<300&&!ok;k++){X.placeOnRoad(c,0);const wx=c.x+Math.cos(c.a)*${dist},wy=c.y+Math.sin(c.a)*${dist};ok=X.tileAt(Math.floor(wx/16),Math.floor(wy/16))===X.T.ROAD;
          /* the car and the walker on the same straight piece of street: a car that turns at a junction before the walker would brush past it */
          const ah=Math.abs(Math.cos(c.a))>0.99,u0=ah?c.x:c.y,u1=ah?wx:wy;ok=ok&&Math.floor(u0/224)===Math.floor(u1/224)&&u0%224>=64&&u1%224>=64}
        G.cars.push(c);G.S.foot={x:c.x+Math.cos(c.a)*${dist},y:c.y+Math.sin(c.a)*${dist},ph:0,mv:0,stun:0,face:1};window.__c=c;
        G.me.x=c.x+300;G.me.y=c.y;G.S.cam.x=c.x;G.S.cam.y=c.y})()`);   /* the player's car near the scene: a car more than 1400 px away is recycled */
      let min=1e9,sp=0;
      for(let i=0;i<40;i++){await page.sleep(100);const q=JSON.parse(await E(`(()=>{const c=window.__c,f=__G.S.foot;return JSON.stringify({sp:Math.hypot(c.vx,c.vy),d:Math.hypot(c.x-f.x,c.y-f.y)})})()`));min=Math.min(min,q.d);sp=q.sp}
      worst=Math.min(worst,min);console.log("   trial",min.toFixed(0),sp.toFixed(1));if(sp<15&&min<150)stopped++;
    }
    ok(worst>14&&stopped>=1,name+': never closer than '+worst.toFixed(0)+' px; stopped for the walker in '+stopped+' of 5 trials');
  }
  /* a walker steps across the lane of an approaching car at a zebra crossing: no car (except the rude few) drives through */
  let clean=0;const N=8;
  for(let trial=0;trial<N;trial++){
    await E(`(()=>{const G=__G,X=G.X;G.cars.length=0;const c=X.newCar('civ');c.rude=false;c.t='lada';c.col='#3366cc';
      const spr=X.carSprite({t:'lada',col:'#3366cc',seed:c.seed,rust:0});c.spr=spr;c.L=spr.L;c.W=spr.W;
      for(let k=0;k<300;k++){X.placeOnRoad(c,0);if(Math.abs(Math.sin(c.a))>0.99&&Math.sin(c.a)>0&&c.y<1500+672&&(c.cj+1)*224-8-c.y>=120)break}   /* at least 120 px before the crossing: a car closer than its braking distance cannot stop for anyone */
      c.vx=0;c.vy=c.cruise;G.cars.push(c);window.__c=c;
      const wy=(c.cj+1)*224-8;G.S.foot={x:c.x+90,y:wy,ph:0,mv:0,stun:0,face:1};window.__thru=false;
      G.me.x=c.x+300;G.me.y=wy;G.S.cam.x=c.x;G.S.cam.y=wy})()`);
    for(let i=0;i<70;i++){await page.sleep(100);await E(`(()=>{const f=__G.S.foot,c=window.__c;f.x-=4.5;if(Math.hypot(c.x-f.x,c.y-f.y)<14)window.__thru=true})()`)}
    if(!(await E(`window.__thru`)))clean++;
  }
  ok(clean===N,'a walker crossing at a zebra is not run through ('+clean+' of '+N+' clean)');
  ok(await E(`(()=>{const c=__G.X.newCar('civ');return c.rude===true||c.rude===false})()`),'civilians have a rude flag (about 6% never stop)');
  /* zoo pens: no pedestrian is ever inside one */
  const zoo=JSON.parse(await E(`(()=>{const G=__G;const pk=G.PARKS.find(p=>p.kind==='zoo');const q=pk.pens[0];
    G.me.x=((q.x0+q.x1)/2)*16;G.me.y=((q.y0+q.y1)/2)*16;
    G.peds.push({x:G.me.x,y:G.me.y,dx:1,dy:0,sp:15,col:'#fff',flee:0,ph:1.5});return JSON.stringify({n:G.peds.length})})()`));
  await page.sleep(4000);
  const inside=await E(`(()=>{const G=__G;const q=G.PARKS.find(p=>p.kind==='zoo').pens;return G.peds.filter(p=>{const tx=Math.floor(p.x/16),ty=Math.floor(p.y/16);return q.some(r=>tx>=r.x0&&tx<=r.x1&&ty>=r.y0&&ty<=r.y1)}).length})()`);
  ok(inside===0,'no pedestrian stays inside a zoo pen ('+inside+' found)');
  ok(!(page.errors&&page.errors.length),'no script errors '+JSON.stringify(page.errors||[]));
  if(fails)process.exitCode=1;
});
