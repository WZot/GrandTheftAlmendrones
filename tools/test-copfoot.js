#!/usr/bin/env node
/* Cops go after the walking player, not the parked car: a chasing cop closes in on the walker, stops him with the pull-over dialog,
   the walker can run from it, a crash with the parked car does not count, and heat cools when the walker lies low. Usage: node tools/test-copfoot.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  /* a long clear stretch of road: the car stands at one end, the walker 300 px along it */
  await E(`(()=>{const G=__G;G.S.mode='play';G.cars.length=0;G.peds&&(G.peds.length=0);
    let sx=0,sy=0;outer:for(let i=0;i<=11;i++)for(let ty=10;ty<130;ty++){const tx=i*14;let ok=true;for(let k=0;k<30&&ok;k++)for(let w=0;w<4;w++)if(G.tileAt(tx+w,ty+k)!==G.T.ROAD)ok=false;if(ok){sx=(tx+2)*16;sy=ty*16;break outer}}
    window.__s={sx,sy};G.me.x=sx;G.me.y=sy;G.me.vx=G.me.vy=0;G.me.a=Math.PI/2;G.S.foot={x:sx+10,y:sy+300,ph:0,mv:0,stun:0,face:1};G.S.cam.x=sx;G.S.cam.y=sy+150;G.S.heat=2;G.S.pullImmune=0;
    const c=G.X.newCar('cop');c.x=sx-8;c.y=sy+60;c.a=Math.PI/2;c.state='chase';c.lost=0;G.cars.push(c);window.__c=c})()`);
  await page.sleep(1500);
  const d1=await E(`Math.hypot(__c.x-__G.S.foot.x,__c.y-__G.S.foot.y)`),d2=await E(`Math.hypot(__c.x-__G.me.x,__c.y-__G.me.y)`);
  ok(d1<150&&d2>150,'the cop drives toward the walker, not the parked car ('+Math.round(d1)+' px to the walker, '+Math.round(d2)+' px to the car)');
  for(let i=0;i<40&&(await E(`__G.S.mode`))!=='pull';i++)await page.sleep(300);
  ok((await E(`__G.S.mode`))==='pull','the cop that reaches the walker stops him with the pull-over dialog');
  await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'f',code:'KeyF',windowsVirtualKeyCode:70});await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'f',code:'KeyF',windowsVirtualKeyCode:70});
  ok((await E(`__G.S.mode`))==='play'&&(await E(`__G.S.heat`))>=2,'running from it works on foot and keeps the heat');
  /* a walker who stands still and unseen cools down */
  await E(`(()=>{const G=__G;G.cars.length=0;G.S.heat=2;G.S.lowT=0})()`);
  await page.sleep(9000);
  ok((await E(`__G.S.heat`))<1.6,'heat cools while the walker stands still and no cop is near ('+(await E(`__G.S.heat.toFixed(2)`))+')');
  console.log(fails?fails+' FAILED':'all passed');process.exitCode=fails?1:0;
});
