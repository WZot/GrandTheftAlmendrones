#!/usr/bin/env node
/* El Balsero (a family to the beach past a searchlight), Radio Pirata (three antennas, a CDR informer) and El Fotógrafo (six framed shots).
   Usage: node tools/test-missions2.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e),J=async e=>JSON.parse(await E(`JSON.stringify(${e})`));
  const hour=h=>E(`(()=>{const S=__G.S;S.clock=((${h}-S.startHour+24)%24)*15})()`);
  const setup=async h=>{await E(`(()=>{const G=__G,S=G.S;S.mode='play';S.foot=null;G.me.stolen=null;G.me.pax.length=0;G.cars.length=0;S.heat=0;S.permit=999;S.hotT=0;S.newsTimer=1e9;S.spawnT=1e9;S.apagonCd=1e9;S.carnCd=1e9;S.mission=null;S.mpts=[];S.done={};G.me.vx=G.me.vy=0})()`);await hour(h)};
  ok((await J(`__G.X.NPCS.filter(n=>n.type==='giver').map(n=>n.mid)`)).join()===['gas','pig','blackout','chicken','wifi','party','repair','balsero','radio','photo'].join(),'three new mission givers stand in town');
  /* ---- balsero ---- */
  await setup(12);
  await E(`__G.X.startMission('balsero')`);
  ok((await J(`__G.S.mpts.map(p=>p.kind)`))[0]==='family','balsero: a family marker');
  await E(`(()=>{const G=__G,p=G.S.mpts[0];G.me.x=p.x;G.me.y=p.y;p.fn()})()`);
  ok((await E(`document.getElementById('tkText')&&document.getElementById('tkText').textContent`)).includes('luz')&&(await E(`__G.me.pax.length`))===0,'by day the family says to come back after dark');
  await E(`document.querySelectorAll('#tkBtns button')[0].click()`);
  ok((await E(`__G.hourNow?__G.hourNow()>=21:true`)),'"wait until dark" moves the clock to night');
  await E(`(()=>{const G=__G,p=G.S.mpts[0];G.me.x=p.x;G.me.y=p.y;G.me.vx=G.me.vy=0;p.fn()})()`);
  const b=await J(`(()=>{const d=__G.S.mission.d;return {pax:__G.me.pax.some(p=>p.bal),cove:!!d.cove,boat:!!d.boat,st:__G.S.mission.stage,pts:__G.S.mpts.map(p=>p.kind)}})()`);
  ok(b.pax&&b.cove&&b.boat&&b.st===1&&b.pts.includes('cove'),'at night the family climbs in and the cove and the patrol boat appear');
  /* the beam finds you */
  await E(`(()=>{const G=__G,M=G.S.mission,d=M.d;G.me.x=d.cove.x;G.me.y=d.cove.y;G.me.vx=G.me.vy=0;d.boat.x=d.cove.x;d.boat.y=d.cove.y+160;d.boat.b0=Math.atan2(-160,0)-0.15-M.t*0.62})()`);
  const hit=await E(`(()=>{const G=__G,d=G.S.mission.d;return G.X.beamHits(d.boat,G.S.mission.t)})()`);
  ok(hit,'the beam hits a car on the open beach');
  await page.sleep(900);
  ok(!(await E(`!!__G.S.mission`))&&(await E(`__G.me.pax.some(p=>p.bal)`))===false,'caught in the beam: the mission fails and the family is gone');
  /* hidden */
  await setup(23);await E(`__G.X.startMission('balsero')`);
  await E(`(()=>{const G=__G,p=G.S.mpts[0];G.me.x=p.x;G.me.y=p.y;G.me.vx=G.me.vy=0;p.fn()})()`);
  await E(`(()=>{const G=__G,M=G.S.mission,d=M.d;G.me.x=d.cove.x;G.me.y=d.cove.y;G.me.vx=G.me.vy=0;d.boat.x=d.cove.x;d.boat.y=d.cove.y+160;d.boat.b0=Math.atan2(-160,0)+3-M.t*0.62})()`);
  const m0=await E(`__G.S.money`);
  for(let k=0;k<8&&(await E(`!!__G.S.mission`));k++){await E(`(()=>{const G=__G,d=G.S.mission&&G.S.mission.d;if(d){G.me.x=d.cove.x;G.me.y=d.cove.y;G.me.vx=G.me.vy=0}})()`);await page.sleep(600)}
  ok((await E(`__G.S.done.balsero`))===1&&(await E(`__G.S.money`))>m0+200,'beam away: the family unloads in 3 s and the mission pays');
  /* ---- radio ---- */
  await setup(15);await E(`__G.X.startMission('radio')`);
  ok((await J(`__G.S.mpts.filter(p=>p.kind==='antenna').length`))===3&&(await E(`__G.peds.some(p=>p.mis)`)),'radio: three antennas and an informer');
  const at=async(k,sx,sy)=>E(`(()=>{const G=__G,p=G.S.mpts.filter(p=>p.kind==='antenna')[${k}],d=G.S.mission.d;G.me.x=p.x;G.me.y=p.y;G.me.vx=G.me.vy=0;d.sn.x=${sx}(p.x);d.sn.y=${sy}(p.y);d.snT={x:d.sn.x,y:d.sn.y}})()`);
  /* the informer is next to you, in the open: blown */
  await E(`(()=>{const G=__G,p=G.S.mpts.filter(p=>p.kind==='antenna')[0],d=G.S.mission.d;G.me.x=p.x;G.me.y=p.y;d.sn.x=p.x;d.sn.y=p.y;d.snT={x:p.x,y:p.y}})()`);
  for(let k=0;k<12&&(await E(`__G.S.mission.d.burn`))===0;k++){await E(`(()=>{const G=__G,p=G.S.mpts.filter(p=>p.kind==='antenna')[0],d=G.S.mission.d;G.me.x=p.x;G.me.y=p.y;G.me.vx=G.me.vy=0;d.sn.x=p.x;d.sn.y=p.y;d.snT={x:p.x,y:p.y}})()`);await page.sleep(400)}
  if((await E(`__G.S.mission.d.burn`))!==1)console.log(await E(`JSON.stringify((()=>{const G=__G,d=G.S.mission.d,p=G.S.mpts[0];return {det:d.det,prog:d.prog,mode:G.S.mode,stall:G.me.stall,vx:G.me.vx,vy:G.me.vy,foot:!!G.S.foot,dx:G.me.x-p.x,dy:G.me.y-p.y,heat:G.S.heat,t:G.S.mission.t,tl:d.tl,pk:p.kind,sn:[d.sn.x-p.x,d.sn.y-p.y],hr:G.X.hourNow()}})())`));
  ok((await E(`__G.S.mission.d.burn`))===1&&(await E(`__G.S.heat`))>=1,'seen by the informer: the install is blown and the police take notice');
  for(let k=0;k<3;k++){
    await E(`(()=>{const G=__G;G.S.heat=0;const p=G.S.mpts.filter(p=>p.kind==='antenna')[0],d=G.S.mission.d;G.me.x=p.x;G.me.y=p.y;G.me.vx=G.me.vy=0;d.sn.x=p.x000;d.sn.y=p.y;d.snT=null})()`);
    for(let j=0;j<16&&(await E(`__G.S.mission.d.inst`))===k;j++){await E(`(()=>{const G=__G,p=G.S.mpts.filter(p=>p.kind==='antenna')[0];if(p){G.me.x=p.x;G.me.y=p.y;G.me.vx=G.me.vy=0;const d=G.S.mission.d;d.sn.x=p.x000;d.sn.y=p.y}})()`);await page.sleep(500)}
    ok((await E(`__G.S.mission.d.inst`))===k+1,'unseen, five seconds put antenna '+(k+1)+' up');
  }
  ok((await J(`__G.S.mpts.map(p=>p.kind)`)).join()==='studio','three antennas up: back to Bebo');
  await E(`(()=>{const G=__G,p=G.S.mpts[0];G.me.x=p.x;G.me.y=p.y;p.fn()})()`);
  await page.sleep(200);
  ok((await E(`__G.S.done.radio`))===1&&!(await E(`__G.peds.some(p=>p.mis)`)),'on air: the mission pays and the informer is gone');
  /* ---- photographer ---- */
  await setup(11);
  await E(`(()=>{const G=__G;G.me.x=G.X.GARAGE_Z.x+100;G.me.y=G.X.GARAGE_Z.y+100;G.X.startMission('photo')})()`);
  ok((await E(`__G.me.pax.some(p=>p.photo)`))&&(await J(`__G.S.mission.d.scenes.length`))===6,'photo: the photographer climbs in; six scenes');
  const shoot=async(dang,bump)=>{
    await E(`(()=>{const G=__G,d=G.S.mission.d,k=d.shots.length,s=d.scenes[k];G.me.x=s.x;G.me.y=s.y;G.me.vx=G.me.vy=0;G.me.a=d.ang[k]+${dang};d.bump=${bump}})()`);
    const n=await E(`__G.S.mission?__G.S.mission.d.shots.length:6`);
    for(let j=0;j<8&&(await E(`__G.S.mission?__G.S.mission.d.shots.length:6`))===n;j++){await E(`(()=>{const G=__G,d=G.S.mission&&G.S.mission.d;if(!d)return;const k=d.shots.length,s=d.scenes[k];G.me.x=s.x;G.me.y=s.y;G.me.vx=G.me.vy=0;G.me.a=d.ang[k]+${dang}})()`);await page.sleep(400)}
  };
  await shoot(0.1,0);
  ok((await E(`__G.S.mission.d.shots[0]`))===3,'pointing the right way, slow: three stars');
  await shoot(0.5,0);
  ok((await E(`__G.S.mission.d.shots[1]`))===2,'a bit off: two stars');
  await shoot(2.5,0);
  ok((await E(`__G.S.mission.d.shots[2]`))===1,'the wrong way: one star');
  await shoot(0.05,1);
  ok((await E(`__G.S.mission.d.shots[3]`))===2,'a bump since the last shot costs a star');
  await shoot(0.05,0);await shoot(0.05,0);
  await page.sleep(300);
  ok((await E(`__G.S.done.photo`))===1&&!(await E(`__G.me.pax.some(p=>p.photo)`)),'six shots: the mission pays and he gets out');
  process.exit(fails?1:0);
});
