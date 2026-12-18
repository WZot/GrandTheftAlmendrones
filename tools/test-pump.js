#!/usr/bin/env node
/* Gas pump: the offered price and the price paid agree. A nearly full tank (98..100) shows "the tank is full" and costs nothing;
   a tank that is really low is filled to 100 and charged what the prompt said. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const press=async()=>{await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'e',code:'KeyE',windowsVirtualKeyCode:69});await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'e',code:'KeyE',windowsVirtualKeyCode:69});await page.sleep(150)};
  const atPump=async fuel=>{await E(`(()=>{const G=__G,z=G.X.GAS_Z[0];G.S.mode='play';G.S.shortage=0;G.S.gasStock.s0=100;G.S.ration=null;G.S.gasDrain=1e9;G.S.newsTimer=1e9;G.me.x=z.x;G.me.y=z.y;G.me.vx=G.me.vy=0;G.me.fuel=${fuel};G.S.money=500;G.S.foot=null})()`);await page.sleep(250);return E(`__G.S.zone?__G.S.zone.t:''`)};
  const hold=async ms=>{await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'e',code:'KeyE',windowsVirtualKeyCode:69});await page.sleep(ms);await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'e',code:'KeyE',windowsVirtualKeyCode:69});await page.sleep(200)};
  /* a full tank: no offer, no charge */
  for(const f of [99.7,99.9,100]){
    const t=await atPump(f);const m0=await E(`__G.S.money`);await hold(400);
    ok(/full/i.test(t)&&(await E(`__G.S.money`))===m0,'fuel '+f+': prompt "'+t+'", nothing charged');
  }
  /* holding E for half a second fills about 12 units and charges for exactly those */
  await atPump(40);const m1=await E(`__G.S.money`);await hold(500);
  const f1=await E(`__G.me.fuel`),p1=m1-(await E(`__G.S.money`));
  ok(f1>45&&f1<75&&p1===Math.ceil((f1-40)*1.5-1e-6),'a short hold: fuel 40 -> '+f1.toFixed(1)+', paid $'+p1+' (stopped when E was released)');
  /* releasing stops the flow: no more fuel or money a moment later */
  await page.sleep(500);
  ok((await E(`__G.me.fuel`))<f1+0.5&&(await E(`__G.S.money`))===m1-p1,'nothing more is taken after E is released');
  /* a long hold fills the tank, charges what the missing fuel costs, and stops by itself */
  await atPump(60);const m2=await E(`__G.S.money`);await hold(3000);
  ok((await E(`__G.me.fuel`))>99.5&&m2-(await E(`__G.S.money`))===Math.ceil(40*1.5-1e-6),'a long hold fills the tank for $60 and stops');
  /* never spends more than the player has */
  await atPump(10);await E(`__G.S.money=12`);await hold(3000);
  const mm=await E(`__G.S.money`),ff=await E(`__G.me.fuel`);
  ok(mm>=0&&mm<=1&&ff>10&&ff<20.5,'with $12 the tank only gets what $12 buys (money '+mm+', fuel '+ff.toFixed(1)+')');
  if(fails)process.exitCode=1;
});
