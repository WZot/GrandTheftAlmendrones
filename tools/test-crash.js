#!/usr/bin/env node
/* Crashes between traffic cars: a hard hit near the player stops both cars with hazard lights, people gather, a tow truck comes and
   hauls the cars away; soft hits, far hits and hits with the player's own car start nothing; two crashes at a time at most.
   Usage: node tools/test-crash.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e),J=async e=>JSON.parse(await E(`JSON.stringify(${e})`));
  await E(`(()=>{const G=__G;G.S.mode='play';G.S.foot=null;G.S.newsTimer=1e9;G.S.spawnT=1e9;G.S.crashCd=0;G.me.vx=G.me.vy=0;
    window.mk=(dx,dy)=>{const c=G.X.newCar('civ');c.x=G.me.x+dx;c.y=G.me.y+dy;c.vx=c.vy=0;G.cars.push(c);return c};
    G.cars.length=0;G.peds.length=0;window.A=mk(120,0);window.B=mk(140,6)})()`);
  await E(`__G.maybeCrash(A,B,10)`);
  ok(!(await E(`!!A.crash`)),'a soft bump starts nothing');
  await E(`(()=>{const G=__G;const f=G.X.newCar('civ');f.x=G.me.x+900;f.y=G.me.y;const g=G.X.newCar('civ');g.x=f.x+20;g.y=f.y;G.cars.push(f,g);G.maybeCrash(f,g,60);window.far=!!f.crash})()`);
  ok(!(await E(`far`)),'a crash far from the player starts nothing');
  await E(`__G.maybeCrash(A,B,60)`);
  ok(await E(`!!A.crash&&!!B.crash`),'a hard hit stops both cars with hazard lights');
  ok((await E(`__G.peds.filter(p=>p.gawk>__G.S.clock).length`))>=1,'people gather to look');
  ok((await E(`__G.S.crashCd`))>=40,'the next crash waits at least 40 s');
  await E(`(()=>{const G=__G;G.S.crashCd=0;const c=G.X.newCar('civ'),d=G.X.newCar('civ');c.x=G.me.x-100;c.y=G.me.y;d.x=c.x-20;d.y=c.y;G.cars.push(c,d);G.maybeCrash(c,d,60);window.C=c})()`);
  ok(!(await E(`!!C.crash`)),'at most two crashed cars at a time');
  const x0=await J(`[A.x,A.y]`);await page.sleep(2000);
  ok(Math.hypot((await E(`A.x`))-x0[0],(await E(`A.y`))-x0[1])<8,'the crashed car stays where it is');
  ok(await E(`__G.cars.some(c=>c.crash)&&!__G.cars.some(c=>c.kind==='tow')`),'no tow truck yet');
  /* the tow truck */
  let tow=false;for(let k=0;k<30&&!tow;k++){await page.sleep(1000);tow=await E(`__G.cars.some(c=>c.kind==='tow')`)}
  ok(tow,'a tow truck arrives');
  let gone=false;for(let k=0;k<70&&!gone;k++){await page.sleep(1000);gone=await E(`!__G.cars.some(c=>c.crash&&!c.dead)`)}
  ok(gone&&(await E(`!!A.towed&&!!B.towed`)),'the tow truck hauls both crashed cars away (not just a timeout)');
  /* the player's own car is not part of it */
  await E(`(()=>{const G=__G;G.S.crashCd=0;const c=G.X.newCar('civ');c.x=G.me.x+40;c.y=G.me.y;G.cars.push(c);G.maybeCrash(G.me,c,60);window.D=c})()`);
  ok(!(await E(`!!D.crash`)),'a hit with the player starts no crash');
  process.exit(fails?1:0);
});
