#!/usr/bin/env node
/* The Palacio de la Unidad: the palace in the north with its gate stop, two parked limousines, the secretary (job hub) and
   guards; three smooth official rides earn the government limousine; a rough ride does not count; stealing a limousine sets
   a long hot timer and sends the army. Usage: node tools/test-palace.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e),J=async e=>JSON.parse(await E(`JSON.stringify(${e})`));
  const pal=await J(`(()=>{const k=__G.PARKS.find(k=>k.kind==='palace');return k&&{xc:k.xc,y0:k.y0,y1:k.y1,gate:k.gate,n:__G.PARKS.length}})()`);
  ok(pal&&pal.n===11&&pal.gate,'the palace is the eleventh park and has a gate');
  const st=await J(`__G.paradas.filter(s=>s.name==='Palacio de la Unidad').map(s=>({x:s.x,y:s.y,lm:s.lm}))`);
  ok(st.length===1&&st[0].lm,'one landmark pickup point at the gate');
  ok((await E(`__G.tileAt?__G.tileAt(${pal.gate.tx},${pal.gate.ty}):2`))===2,'the gate stop stands on a sidewalk');
  ok((await J(`__G.cars.filter(c=>c.t==='limo'&&c.palace&&c.locked&&c.alarm).length`))===2,'two locked limousines with alarms on the forecourt');
  ok((await J(`__G.X.NPCS.filter(n=>n.type==='palace').length+':'+__G.X.NPCS.filter(n=>n.type==='guard').length`))==='1:2','a secretary and two guards');
  const setup=()=>E(`(()=>{const G=__G;G.S.mode='play';G.S.foot=null;G.me.stolen=null;G.me.pax.length=0;G.cars.length=0;G.S.heat=0;G.S.permit=999;G.S.hotT=0;G.S.shortage=0;G.S.newsTimer=1e9;G.S.spawnT=1e9;G.me.vx=G.me.vy=0;G.me.fuel=100;G.me.stall=null;const g=G.paradas.find(p=>p.name==='Palacio de la Unidad');G.me.x=g.x;G.me.y=g.y+20;g.q.length=0;G.paradas.forEach(p=>p.q.length=0)})()`);
  const talk=()=>E(`(()=>{__G.palaceTalk()})()`);
  const btn=i=>E(`(()=>{const b=document.querySelectorAll('#tkBtns button')[${i}];const r={dis:b.disabled,t:b.textContent};b.click();return JSON.stringify(r)})()`);
  /* refused in a stolen car */
  await setup();await E(`__G.me.stolen={t:'alm',col:'#fff',seed:1,rust:0}`);await talk();
  ok((await E(`document.getElementById('tkText').textContent`)).includes('robado')&&(await J(`document.querySelector('#tkBtns button').disabled`)),'the secretary refuses a stolen car');
  await E(`document.querySelectorAll('#tkBtns button')[1].click()`);
  /* a job */
  const ride=async(rough)=>{
    await setup();await talk();
    ok(!(await J(`document.querySelector('#tkBtns button').disabled`)),'in your own car the secretary offers a job (favour '+(await E(`__G.S.favor`))+')');
    await btn(0);
    const q=await J(`(()=>{const g=__G.paradas.find(p=>p.name==='Palacio de la Unidad');return g.q.map(x=>({trait:x.trait,fare:x.fare}))})()`);
    ok(q.length===1&&q[0].trait==='vip','an official waits at the gate ('+JSON.stringify(q)+')');
    await talk();
    ok((await E(`document.getElementById('tkText').textContent`)).includes('espera'),'the secretary says the official is waiting');
    await E(`document.querySelector('#tkBtns button').click()`);
    /* honk and board */
    await E(`(()=>{const g=__G.paradas.find(p=>p.name==='Palacio de la Unidad');__G.me.x=g.x;__G.me.y=g.y;__G.S.hail=10;__G.S.mode='play'})()`);
    await page.sleep(2500);
    ok((await E(`__G.me.pax.length`))===1&&(await E(`__G.me.pax[0].trait`))==='vip','the official climbs in');
    if(rough)await E(`__G.me.pax[0].rough=80`);
    for(let g=0;g<4&&(await E(`!!__G.me.pax[0].route&&__G.me.pax[0].leg<__G.me.pax[0].route.length-1`));g++){   /* the delegation's sightseeing stops */
      await E(`(()=>{const G=__G,p=G.me.pax[0];G.me.x=p.dest.x;G.me.y=p.dest.y;G.me.vx=G.me.vy=0})()`);await page.sleep(2600)}
    await E(`(()=>{const G=__G,p=G.me.pax[0];G.me.x=p.dest.x;G.me.y=p.dest.y;G.me.vx=G.me.vy=0})()`);
    await page.sleep(1200);
  };
  await ride(true);
  ok((await E(`__G.S.favor`))===0&&(await E(`__G.me.pax.length`))===0,'a rough ride is paid but does not count');
  for(let k=1;k<=3;k++){await ride(false);ok((await E(`__G.S.favor`))===k,'a smooth ride counts: favour '+k)}
  await setup();await talk();
  ok((await E(`document.getElementById('tkText').textContent`)).includes('servicios prestados'),'after three favours the secretary offers the keys');
  await btn(0);
  ok((await J(`__G.S.stash.some(s=>s.t==='limo')`))&&(await E(`__G.S.limoGiven`))===1,'the limousine is in the garage car park');
  await talk();
  ok((await E(`document.getElementById('tkText').textContent`)).includes('Ministro'),'afterwards he offers the next job (the escort)');
  await E(`document.querySelector('#tkBtns button').click()`);
  /* the earned limousine is yours: not stolen, no hot timer, no papers, no chop shop, and it survives a save */
  await setup();
  await E(`(()=>{const G=__G;const i=G.S.stash.findIndex(s=>s.t==='limo');G.X.fetchCar(i);const c=G.cars.find(c=>c.t==='limo'&&c.mine);G.S.mode='play';G.stealCar(c)})()`);
  ok((await E(`__G.me.stolen.t==='limo'&&__G.me.stolen.owned===1&&__G.S.hotT===0`)),'the earned limousine is driven as your own (owned, not hot)');
  ok(!(await J(`__G.X.shopRows().some(r=>r.id==='reg')`)),'no "re-register" row for it in the garage');
  await page.sleep(1500);
  ok((await E(`document.getElementById('hotline').classList.contains('hidden')`)),'no stolen-car line in the HUD');
  ok((await E(`__G.S.heat`))===0,'no heat, no army');
  const rt2=await J(`(()=>{const G=__G;const a=JSON.parse(JSON.stringify(G.snapshot()));G.me.stolen=null;G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))));return G.me.stolen&&G.me.stolen.owned})()`);
  ok(rt2===1,'the owned flag survives a save and load');
  await E(`(()=>{const G=__G;G.me.stolen=null;G.S.stash.length=0;G.S.favor=0;G.S.limoGiven=0})()`);
  /* theft: long hot timer, army */
  await setup();
  await E(`(()=>{const G=__G,c=G.cars.find(c=>c.t==='limo')||null})()`);
  await E(`(()=>{const G=__G,k=G.PARKS.find(k=>k.kind==='palace');G.S.mode='play';G.me.x=(k.xc+0.5)*16;G.me.y=(k.y0+14)*16})()`);
  await E(`__G.makePalaceLimos?0:0`);
  const limo=await J(`__G.cars.filter(c=>c.t==='limo')`);
  ok(limo.length===0,'(cars were cleared for the test)');
  await E(`(()=>{const G=__G;G.makePalaceLimos()})()`);
  await E(`(()=>{const G=__G,c=G.cars.find(c=>c.t==='limo');c.locked=false;c.alarm=false;G.me.pax.length=0;G.stealCar(c)})()`);
  ok((await E(`__G.me.stolen.t`))==='limo'&&(await E(`Math.round(__G.S.hotT)`))===90&&(await E(`__G.hotMax()`))===90,'a stolen limousine stays hot for 90 s (three times as long)');
  ok((await E(`__G.S.heat`))>=3,'the heat is 3 at once');
  await E(`__G.S.milCD=0`);await page.sleep(3000);
  ok((await E(`__G.cars.filter(c=>c.mil).length`))>=1,'an army truck joins the chase');
  /* the garage: re-registering a hot limousine costs $600, an ordinary car $100 */
  await E(`(()=>{__G.S.money=1000})()`);
  ok((await E(`__G.X.shopRows().find(r=>r.id==='reg').price`))===600,'re-registering a hot limousine costs $600');
  await E(`(()=>{__G.buy('reg')})()`);
  ok((await E(`__G.S.money`))===400&&(await E(`__G.S.hotT`))===0,'it is paid and the limousine is cold');
  await E(`(()=>{__G.me.stolen.t='alm';__G.S.hotT=30})()`);
  ok((await E(`__G.X.shopRows().find(r=>r.id==='reg').price`))===100,'an ordinary stolen car still costs $100');
  await E(`(()=>{__G.me.stolen.t='limo'})()`);
  /* save */
  const rt=await J(`(()=>{const G=__G;G.S.favor=2;G.S.limoGiven=1;const a=JSON.parse(JSON.stringify(G.snapshot()));G.S.favor=0;G.S.limoGiven=0;G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))));return [G.S.favor,G.S.limoGiven,G.me.stolen&&G.me.stolen.t]})()`);
  ok(rt[0]===2&&rt[1]===1&&rt[2]==='limo','favour, the gift flag and a stolen limousine survive a save');
  console.log(fails?fails+' FAILED':'all passed');process.exitCode=fails?1:0;
});
