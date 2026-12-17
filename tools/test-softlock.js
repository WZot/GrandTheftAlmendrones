#!/usr/bin/env node
/* Soft-lock scenarios: broke and out of fuel, sinking, arrest and walking into the sea, each with and without a stolen car.
   Each scenario must end with the player able to play on. Usage: node tools/test-softlock.js */
const run=require('./headless');
run(async page=>{
  await page.open();let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
  const ev=e=>page.eval(e);
  await ev("window.__press=(c,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:c,key:c.replace('Key','').toLowerCase(),bubbles:true}))");
  const steal=()=>ev(`(()=>{const G=__G;G.toggleFoot();const c=G.cars.find(c=>c.kind==='parked'&&!c.locked);G.S.foot.x=c.x+12;G.S.foot.y=c.y+10;G.toggleFoot();return !!G.me.stolen})()`);
  /* 1. broke and out of fuel: the car must still move (limp speed) and no screen may trap the player */
  await ev("(()=>{const G=__G;G.S.money=0;G.me.fuel=0;G.me.pax=[]})()");
  const v=await ev("(()=>{const G=__G;return G.me.fuel<=0})()");ok(v,'scenario: $0 and empty tank set up');
  await ev("window.__press('KeyW',true)");await page.sleep(4000);await ev("window.__press('KeyW',false)");
  ok(await ev("Math.hypot(__G.me.vx,__G.me.vy)>5")||await ev("__G.S.mode!=='play'"),'out of fuel and broke: the car still rolls (limp speed) or a menu is open');
  /* 2. sinking with no money, in the own car and in a stolen one */
  for(const stolen of [false,true]){
    await ev("(()=>{const G=__G;G.S.mode='play';G.S.money=0;G.S.foot=null})()");
    if(stolen)ok(await steal(),'stole a car for the sink test');
    await ev("__G.X.startSink(0,1,120)");await page.sleep(500);
    const mode=await ev("__G.S.mode");
    await page.sleep(9000);
    const r=JSON.parse(await ev("JSON.stringify({mode:__G.S.mode,stolen:!!__G.me.stolen,fin:Number.isFinite(__G.me.x),fuel:Math.round(__G.me.fuel),money:__G.S.money})"));
    ok(mode==='sink'&&r.mode==='play'&&!r.stolen&&r.fin&&r.money>=0,'sinking '+(stolen?'in a stolen car':'in the own car')+' with $0 returns to play, stolen car dropped, no debt ('+JSON.stringify(r)+')')}
  /* 3. arrest with a stolen car */
  await ev("(()=>{const G=__G;G.S.mode='play';G.S.foot=null})()");ok(await steal(),'stole a car for the arrest test');
  await ev("__G.X.bust('test')");await page.sleep(9000);
  const j=JSON.parse(await ev("JSON.stringify({mode:__G.S.mode,stolen:!!__G.me.stolen,mine:__G.cars.filter(c=>c.kind==='mine').length})"));
  ok(j.mode==='play'&&!j.stolen&&j.mine===0,'arrest with a stolen car returns to play and drops the stolen car ('+JSON.stringify(j)+')');
  /* 4. walking into the sea */
  await ev("(()=>{const G=__G;G.S.mode='play';G.toggleFoot()})()");
  const sea=JSON.parse(await ev(`(()=>{const G=__G;let p=null;for(let y=G.HPX-20;y>G.HPX*.8&&!p;y-=4)for(let x=40;x<G.WPX-40&&!p;x+=8)if(!G.X.walkOk(x,y)&&G.X.walkOk(x,y-12))p={x,y:y-12};return JSON.stringify(p)})()`));
  if(sea){await ev(`(()=>{const G=__G;G.S.foot.x=${sea.x};G.S.foot.y=${sea.y}})()`);await ev("window.__press('KeyS',true)");await page.sleep(3000);await ev("window.__press('KeyS',false)");
    ok(await ev("__G.X.walkOk(__G.S.foot.x,__G.S.foot.y)"),'on foot, pushing towards the water never ends in the water')}
  else console.log('skip  no shoreline found for the walking test');
  /* 5. a waypoint cannot be put in the sea */
  const wp=await ev("(()=>{const n=__G.S.wps.length;__G.X.addWp(__G.WPX/2,__G.HPX-8,'sea');return __G.S.wps.length-n})()");
  console.log('info  waypoint in the sea added: '+(wp?'yes (check unreachable-target handling)':'no'));
  console.log(fails?fails+' failed':'all passed');if(fails)throw new Error('soft-lock tests failed');
});
