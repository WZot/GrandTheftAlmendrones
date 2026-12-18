#!/usr/bin/env node
/* The palace jobs after the first: the delegation (a three-stop tour), the envelope (no police, on time), the Minister's escort (an AI
   limousine you must follow) and the defector (the army Mi-8 hunts you). Usage: node tools/test-palacejobs.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e),J=async e=>JSON.parse(await E(`JSON.stringify(${e})`));
  const setup=()=>E(`(()=>{const G=__G,S=G.S;S.mode='play';S.foot=null;G.me.stolen=null;G.me.pax.length=0;G.cars.length=0;S.heat=0;S.permit=999;S.hotT=0;S.shortage=0;S.newsTimer=1e9;S.spawnT=1e9;S.apagonCd=1e9;S.carnCd=1e9;S.heli=null;S.heliCd=0;S.clock=((12-S.startHour+24)%24)*15;const g=G.paradas.find(p=>p.name==='Palacio de la Unidad');g.q.length=0;G.me.x=g.x;G.me.y=g.y;G.me.vx=G.me.vy=0})()`);
  const board=async()=>{await E(`(()=>{__G.S.hail=10})()`);await page.sleep(2500)};
  const job=async k=>{await setup();await E(`(()=>{__G.S.favor=${k};__G.S.limoGiven=${k>=3?1:0}})()`);await E(`__G.palaceTalk()`);await E(`document.querySelector('#tkBtns button').click()`)};
  ok((await E(`__G.PALACE_TOTAL`))===5,'five palace jobs');
  /* 1: delegation */
  await job(1);
  let q=await J(`(()=>{const g=__G.paradas.find(p=>p.name==='Palacio de la Unidad');return g.q.map(x=>({job:x.job,r:x.route&&x.route.length}))})()`);
  ok(q.length===1&&q[0].job==='deleg'&&q[0].r===3,'job 1 is a delegation with a three-stop route');
  await board();
  ok((await E(`__G.me.pax.length&&__G.me.pax[0].job`))==='deleg','the delegation climbs in');
  /* 2: envelope, police show up */
  await job(2);await board();
  ok((await E(`__G.me.pax.length&&__G.me.pax[0].job`))==='envelope','the envelope passenger climbs in');
  await E(`__G.S.heat=1`);await page.sleep(500);
  ok(await E(`!!__G.me.pax[0].failed`),'the police show up: the ride will not count');
  await E(`(()=>{const G=__G,S=G.S;S.heat=0;const p=G.me.pax[0];G.me.x=p.dest.x;G.me.y=p.dest.y;G.me.vx=G.me.vy=0})()`);await page.sleep(1200);
  ok((await E(`__G.S.favor`))===2,'and the favour is not counted');
  /* envelope: late */
  await job(2);await board();
  await E(`(()=>{const p=__G.me.pax[0];p.t=p.est*1.5})()`);await page.sleep(400);
  ok(await E(`!!__G.me.pax[0].failed`),'a late envelope ride does not count either');
  /* envelope: clean ride counts */
  await job(2);await board();
  await E(`(()=>{const G=__G,p=G.me.pax[0];G.me.x=p.dest.x;G.me.y=p.dest.y;G.me.vx=G.me.vy=0})()`);await page.sleep(1200);
  ok((await E(`__G.S.favor`))===3,'a clean envelope ride counts');
  /* 3: escort */
  await job(3);
  const e0=await J(`(()=>{const e=__G.S.escort;return e&&{limo:e.c.t,d:Math.round(Math.hypot(e.c.x-__G.me.x,e.c.y-__G.me.y)),n:__G.cars.filter(c=>c.escort).length}})()`);
  ok(e0&&e0.limo==='limo'&&e0.n===1&&e0.d<250,'the Minister\'s limousine appears next to the gate ('+JSON.stringify(e0)+')');
  /* the player follows: put the player beside the limo each step */
  let moved=0,x0=await E(`__G.S.escort.c.x`),y0=await E(`__G.S.escort.c.y`);
  for(let k=0;k<50&&(await E(`!!__G.S.escort`));k++){await E(`(()=>{const G=__G,c=G.S.escort&&G.S.escort.c;if(c){G.me.x=c.x-50*Math.cos(c.a);G.me.y=c.y-50*Math.sin(c.a);G.me.vx=G.me.vy=0}})()`);await page.sleep(500)}
  ok((await E(`__G.S.favor`))===4||(await E(`!!__G.S.escort`)),'the limousine drives (favour '+await E(`__G.S.favor`)+')');
  await E(`(()=>{const G=__G,e=G.S.escort;if(e){e.c.x=e.dest.x;e.c.y=e.dest.y;G.me.x=e.dest.x-30;G.me.y=e.dest.y}})()`);await page.sleep(600);
  ok((await E(`__G.S.favor`))===4&&!(await E(`!!__G.S.escort`)),'at the destination the escort pays and counts');
  /* escort lost */
  await job(3);
  await E(`(()=>{const G=__G;G.me.x=G.S.escort.c.x+900;G.me.y=G.S.escort.c.y})()`);
  for(let k=0;k<30&&(await E(`!!__G.S.escort`));k++){await E(`(()=>{const G=__G,e=G.S.escort;if(e){G.me.x=e.c.x+900;G.me.y=e.c.y}})()`);await page.sleep(500)}
  ok(!(await E(`!!__G.S.escort`))&&(await E(`__G.S.favor`))===3,'if you lose the limousine the job is off');
  /* 4: defector */
  await job(4);await board();
  ok((await E(`__G.me.pax.length&&__G.me.pax[0].job`))==='defector','the defector climbs in');
  let h=false;for(let k=0;k<12&&!h;k++){await page.sleep(500);h=await E(`!!__G.S.heli`)}
  ok(h,'the army Mi-8 comes without any heat');
  ok((await E(`__G.S.heat`))===0,'(the heat is still 0)');
  await E(`(()=>{const G=__G;G.me.x=G.X.GARAGE_Z.x+120;G.me.y=G.X.GARAGE_Z.y+120;G.me.vx=G.me.vy=0})()`);
  for(let k=0;k<40&&!(await E(`__G.S.heat>=4`));k++){await E(`(()=>{const G=__G;G.me.x=G.X.GARAGE_Z.x+120;G.me.y=G.X.GARAGE_Z.y+120;G.me.vx=G.me.vy=0;if(G.S.heli){G.S.heli.x=G.me.x+60;G.S.heli.y=G.me.y;G.S.heli.t=5}})()`);await page.sleep(500)}
  ok((await E(`__G.S.heat`))>=4,'five seconds in the light and the army is on you');
  await E(`(()=>{const G=__G,p=G.me.pax[0];G.S.heat=0;G.me.x=p.dest.x;G.me.y=p.dest.y;G.me.vx=G.me.vy=0})()`);await page.sleep(1200);
  ok((await E(`__G.S.favor`))===5,'delivering him counts: all five jobs done');
  await setup();await E(`__G.palaceTalk()`);
  ok((await E(`document.getElementById('tkText').textContent`)).includes('no hay más trabajo'),'after the last job the secretary has no more work');
  process.exit(fails?1:0);
});
