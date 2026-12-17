#!/usr/bin/env node
/* Gas pump: the offered price and the price paid agree. A nearly full tank (98..100) shows "the tank is full" and costs nothing;
   a tank that is really low is filled to 100 and charged what the prompt said. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const press=async()=>{await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'e',code:'KeyE',windowsVirtualKeyCode:69});await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'e',code:'KeyE',windowsVirtualKeyCode:69});await page.sleep(150)};
  const atPump=async fuel=>{await E(`(()=>{const G=__G,z=G.X.GAS_Z[0];G.S.mode='play';G.S.shortage=0;G.me.x=z.x;G.me.y=z.y;G.me.vx=G.me.vy=0;G.me.fuel=${fuel};G.S.money=500;G.S.foot=null})()`);await page.sleep(250);return E(`__G.S.zone?__G.S.zone.t:''`)};
  /* really full: no offer, no charge */
  for(const f of [99.7,99.9,100]){
    const t=await atPump(f);const m0=await E(`__G.S.money`);await press();
    ok(/full/i.test(t)&&(await E(`__G.S.money`))===m0,'fuel '+f+': prompt "'+t+'", nothing charged');
  }
  /* anything the prompt prices is really sold: the price shown is the price paid and the tank ends full */
  for(const f of [99.4,98.5,60]){
    const t=await atPump(f);const m=await E(`__G.S.money`);const quoted=parseInt((t.match(/\$(\d+)/)||[])[1]);
    await press();
    const paid=m-(await E(`__G.S.money`));
    ok(quoted>0&&paid===quoted&&(await E(`__G.me.fuel`))>99.5,'fuel '+f+': the prompt said $'+quoted+', paid $'+paid+', tank full');
  }
  if(fails)process.exitCode=1;
});
