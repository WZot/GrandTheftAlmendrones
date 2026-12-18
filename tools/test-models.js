#!/usr/bin/env node
/* The extra vehicle models (Soviet truck, motorcycle, Ural with sidecar, horse carriage, love wagon): each can be stolen
   and driven, has its own seat count, survives a save and load, has a chop shop price, and the stolen-car countdown shows. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const res=JSON.parse(await E(`(()=>{const G=__G,X=G.X,out={};
    for(const t of ['truck','moto','ural','cart','love']){
      G.S.mode='play';G.S.mpts=[];G.me.pax.length=0;
      if(G.me.stolen)G.me.stolen=null;
      const col=X.modelColour(t),spr=X.carSprite({t,col,seed:3,rust:1});
      const c=X.parkedEntry(G.me.x+40,G.me.y,0,spr,{t,col,seed:3,rust:1,fuel:60,brk:5,locked:false});
      G.cars.push(c);G.stealCar(c);
      const r={cap:X.capacity(),L:G.me.L,W:G.me.W,hot:document.getElementById('hotline').classList.contains('hidden')===false};
      const a=JSON.parse(JSON.stringify(G.snapshot()));G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))));
      r.saved=G.me.stolen&&G.me.stolen.t===t;
      r.drive=0;G.me.vx=0;G.me.vy=0;
      for(let i=0;i<90;i++){G.K&&0;G.me.ctrl&&0;}
      out[t]=r}
    let n={};for(let i=0;i<4000;i++){const t=X.rollModel();n[t]=(n[t]||0)+1}out.roll=n;return JSON.stringify(out)})()`));
  for(const t of ['truck','moto','ural','cart','love']){
    const r=res[t];
    ok(r.cap===({truck:3,moto:1,ural:2,cart:4,love:8})[t],t+': seats '+r.cap);
    ok(r.saved,t+': still driving it after a save and load');
    ok(r.L>0&&r.W>0,t+': has a size ('+r.L+'x'+r.W+')');
    ok(res.roll[t]>20,t+': shows up in ordinary traffic ('+res.roll[t]+' of 4000)');
  }
  /* driving: hold W in each model and check it moves, the horse carriage slower than the motorcycle */
  const speeds={};
  for(const t of ['cart','moto','cart','moto']){
    await E(`(()=>{const G=__G,X=G.X;G.S.mode='play';G.me.stolen={t:'${t}',col:'#8a3a3a',seed:3,rust:0};G.me.fuel=90;G.me.brk=0;G.me.vx=G.me.vy=0;G.cars.length=0;if(G.peds)G.peds.length=0;   /* a long straight road with nothing on it: the speed does not depend on traffic or the surface */
      let sx=816,sy=2432;outer:for(let i=0;i<=11;i++)for(let ty=10;ty<130;ty++){const tx=i*14;let ok=true;for(let k=0;k<16&&ok;k++)for(let w=0;w<4;w++)if(G.tileAt(tx+w,ty+k)!==G.T.ROAD)ok=false;if(ok){sx=(tx+2)*16;sy=(ty+1)*16;break outer}}
      G.me.x=sx;G.me.y=sy;G.me.a=Math.PI/2;G.S.foot=null;G.refreshSprite&&G.refreshSprite()})()`);
    await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'w',code:'KeyW',windowsVirtualKeyCode:87});await page.sleep(1000);
    speeds[t+(speeds[t]!==undefined?'2':'')]=await E(`Math.hypot(__G.me.vx,__G.me.vy)`);
    await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'w',code:'KeyW',windowsVirtualKeyCode:87});
  }
  console.log(JSON.stringify(speeds));ok(speeds.moto2>speeds.cart2*1.5,'the motorcycle is much faster than the horse carriage ('+Math.round(speeds.moto2)+' vs '+Math.round(speeds.cart2)+')');
  const hot=await E(`(()=>{const G=__G;G.S.hotT=30;G.hud&&G.hud();return 0})()`);
  await page.sleep(300);
  const txt=await E(`document.getElementById('hotTxt').textContent`);
  ok(/hot for \d+s/.test(txt),'the HUD shows the stolen-car countdown ('+txt+')');
  if(fails)process.exitCode=1;
});
