#!/usr/bin/env node
/* Fuel rationing: every gas station has a stock that runs out and is refilled slowly, one customer can take at most 60 per visit,
   a dry station refuses, the fuel sellers (Papo) sell jerry cans, and the stock survives a save. Usage: node tools/test-fuel.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const key=(t,k,c,v)=>page.send('Input.dispatchKeyEvent',{type:t,key:k,code:c,windowsVirtualKeyCode:v});
  const stock=JSON.parse(await E(`JSON.stringify(__G.S.gasStock)`));
  ok(Object.keys(stock).length===3&&Object.values(stock).every(v=>v>=44&&v<=100),'three stations, each with 45 to 100 fuel at the start '+JSON.stringify(stock));
  const atStation=async i=>{await E(`(()=>{const G=__G,z=G.X.GAS_Z[${i}];G.S.mode='play';G.S.foot=null;G.cars.length=0;G.me.x=z.x;G.me.y=z.y;G.me.vx=G.me.vy=0;G.me.fuel=5;G.S.money=500;G.S.ration=null;G.S.gasDrain=1e9;G.S.shortage=0;G.S.newsTimer=1e9;G.S.pump=null;G.me.stall=null})()`);await page.sleep(300)};   /* a few frames, so the zone is the pump and not where the car was before */
  const hold=async s=>{await key('keyDown','e','KeyE',69);await page.sleep(s);await key('keyUp','e','KeyE',69);await page.sleep(300)};
  /* a full station: the ration stops the fill at 60 */
  await atStation(0);await E(`__G.S.gasStock.s0=100`);await hold(5000);
  let f=await E(`__G.me.fuel`),st=await E(`__G.S.gasStock.s0`);
  ok(f>64&&f<66.5&&Math.abs(st-40)<3,'one visit gives at most the ration of 60 (tank 5 → '+f.toFixed(1)+', station '+st.toFixed(1)+')');
  await hold(3000);
  ok((await E(`__G.me.fuel`))<f+0.5,'holding E again at the same station gives nothing more');
  ok((await E(`__G.S.zone&&__G.S.zone.t`)).includes('RACIÓN AGOTADA'),'the prompt says the ration is used up');
  /* a station that is nearly dry gives what is left, then refuses */
  await atStation(1);await E(`__G.S.gasStock.s1=20`);await hold(5000);
  f=await E(`__G.me.fuel`);
  ok(f>24&&f<26.5&&(await E(`__G.S.gasStock.s1`))<2,'a station with 20 left gives 20 and runs dry (tank → '+f.toFixed(1)+')');
  ok((await E(`__G.S.zone&&__G.S.zone.t`)).includes('SIN COMBUSTIBLE'),'a dry station says SIN COMBUSTIBLE');
  /* the tanker refills */
  const [s0,c0]=JSON.parse(await E(`JSON.stringify([__G.S.gasStock.s1,__G.S.clock])`));await page.sleep(8000);
  const [s1,c1]=JSON.parse(await E(`JSON.stringify([__G.S.gasStock.s1,__G.S.clock])`));
  ok(c1-c0>1&&Math.abs((s1-s0)/(c1-c0)-0.3)<0.05,'the stock grows 0.3 per game second ('+((s1-s0)/(c1-c0)).toFixed(3)+')');
  /* fuel sellers */
  const papo=JSON.parse(await E(`JSON.stringify(__G.X.NPCS.filter(n=>n.type==='fuel').map(n=>({x:n.x,y:n.y})))`));
  ok(papo.length===2,'two fuel sellers on the map');
  await E(`(()=>{const G=__G,n=G.X.NPCS.find(n=>n.type==='fuel');G.me.fuel=20;G.S.money=100;G.S.shortage=0;G.X.npcTalk(n)})()`);
  await E(`document.querySelector('#tkBtns button').click()`);
  ok((await E(`__G.me.fuel`))===50&&(await E(`__G.S.money`))===55,'a can costs $45 and gives 30 fuel');
  /* save */
  const rt=await E(`(()=>{const G=__G;G.S.gasStock.s2=33;const a=JSON.parse(JSON.stringify(G.snapshot()));G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))));return Math.round(G.S.gasStock.s2)})()`);
  ok(rt===33,'the station stocks survive a save and load');
  console.log(fails?fails+' FAILED':'all passed');process.exitCode=fails?1:0;
});
