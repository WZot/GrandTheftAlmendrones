#!/usr/bin/env node
/* Police and ambulances have different sirens: the police yelp sweeps its pitch continuously, the ambulance alternates two fixed
   notes, and each is only audible when a car of its own kind is near. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'h',code:'KeyH',windowsVirtualKeyCode:72});await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'h',code:'KeyH',windowsVirtualKeyCode:72});
  await E(`__G.X.AU.ctx.resume()`);await page.sleep(300);
  ok(await E(`!!__G.X.AU.soP&&!!__G.X.AU.so`),'there are two siren oscillators');
  const sample=(n)=>E(`new Promise(r=>{const o=[],t0=performance.now();const f=()=>{o.push([__G.X.AU.soP.frequency.value,__G.X.AU.so.frequency.value,__G.X.AU.sirenP.gain.value,__G.X.AU.siren.gain.value]);if(o.length<${n})setTimeout(f,40);else r(JSON.stringify(o))};f()})`).then(JSON.parse);
  /* only a police car chasing */
  await E(`(()=>{const G=__G,X=G.X;G.S.mode='play';G.cars.length=0;const c=X.newCar('cop');c.x=G.me.x+120;c.y=G.me.y;c.state='chase';G.cars.push(c);return 1})()`);
  await page.sleep(600);
  let s=await sample(40);
  const pf=s.map(v=>v[0]),af=new Set(s.map(v=>Math.round(v[1])));
  ok(Math.max(...pf)-Math.min(...pf)>300,'the police siren sweeps its pitch ('+Math.round(Math.min(...pf))+'..'+Math.round(Math.max(...pf))+' Hz)');
  ok(s[s.length-1][2]>0.01&&s[s.length-1][3]<0.005,'only the police siren is audible with only a cop near');
  /* only an ambulance */
  await E(`(()=>{const G=__G,X=G.X;G.cars.length=0;const c=X.newCar('amb');c.x=G.me.x+120;c.y=G.me.y;c.state='go';c.static=true;G.cars.push(c);return 1})()`);
  await page.sleep(700);
  s=await sample(60);
  const af2=new Set(s.map(v=>Math.round(v[1])));
  const lg=s[s.length-1];ok(lg[3]>0.01&&lg[2]<0.005,'only the ambulance siren is audible with only an ambulance near (gains '+lg[2].toFixed(3)+' / '+lg[3].toFixed(3)+', cars '+(await E(`__G.cars.map(c=>c.kind+':'+c.state).join()`))+')');
  ok([...af2].every(f=>f===520||f===690||f===700),'the ambulance alternates two fixed notes ('+[...af2].join(', ')+' Hz)');
  if(fails)process.exitCode=1;
});
