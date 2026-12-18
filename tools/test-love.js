#!/usr/bin/env node
/* The love wagon: a trail of hearts while it moves, a music-box honk that makes nearby people swoon and toss pesos (each once every
   two minutes), newlyweds who book a romantic tour at any stop, and a longer hot timer. Usage: node tools/test-love.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e),J=async e=>JSON.parse(await E(`JSON.stringify(${e})`));
  await E(`(()=>{const G=__G,S=G.S;S.mode='play';S.foot=null;G.cars.length=0;S.newsTimer=1e9;S.spawnT=1e9;S.permit=999;S.heat=0;S.hail=0;S.mpts&&0;
    const e=G.X.parkedEntry(G.me.x+40,G.me.y,0,G.X.carSprite({t:'love',col:'#ff7aa8',seed:3,rust:0}),{t:'love',col:'#ff7aa8',locked:false,alarm:false});G.cars.push(e);G.stealCar(e);G.me.pax.length=0})()`);
  ok(await E(`__G.me.stolen&&__G.me.stolen.t==='love'`),'the love wagon can be taken');
  ok((await E(`__G.S.hotT`))>=1.5*(await E(`__G.HOT_MAX||30`)),'it stays hot 60% longer ('+await E(`Math.round(__G.S.hotT)`)+' s)');
  /* hearts while moving */
  await E(`(()=>{const G=__G;G.fx.length=0;G.me.vx=60;G.me.vy=0})()`);
  for(let k=0;k<30;k++){await E(`(()=>{__G.me.vx=300})()`);await page.sleep(40)}
  ok((await E(`__G.fx.filter(f=>f.txt==='♥').length`))>=2,'hearts trail behind the moving car');
  /* the honk */
  await E(`(()=>{const G=__G;G.me.vx=G.me.vy=0;G.peds.length=0;for(let k=0;k<6;k++){G.peds.push({x:G.me.x+20+k*8,y:G.me.y+14,dx:1,dy:0,sp:0,col:'#fff',flee:0,ph:0})}G.S.money=100;G.fx.length=0})()`);
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyH',key:'h',bubbles:true}))`);
  await page.sleep(300);
  const m=await E(`__G.S.money`);
  ok(m>=108&&m<=124,'four people toss a few pesos for the honk ($'+(m-100)+')');
  ok((await E(`__G.fx.filter(f=>f.txt==='♥').length`))>=4,'a burst of hearts');
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyH',key:'h',bubbles:true}))`);
  await page.sleep(200);
  ok((await E(`__G.S.money`))<=m+12,'the same people do not pay twice at once');
  /* newlyweds */
  const r=await J(`(()=>{const G=__G,X=G.X;let n=0,honey=0;for(let k=0;k<400;k++){X.paradas.forEach(p=>p.q.length=0);X.spawnPax();for(const p of X.paradas)for(const q of p.q){n++;if(q.honey&&q.route&&q.route.length===3)honey++}}return {n,honey}})()`);
  ok(r.n>0&&r.honey/r.n>0.2,'newlyweds book a romantic tour at ordinary stops ('+r.honey+' of '+r.n+')');
  /* a normal car gets none of it */
  await E(`(()=>{const G=__G;G.me.stolen=null})()`);
  const r2=await J(`(()=>{const G=__G,X=G.X;let n=0,honey=0;for(let k=0;k<200;k++){X.paradas.forEach(p=>p.q.length=0);X.spawnPax();for(const p of X.paradas)for(const q of p.q){n++;if(q.honey)honey++}}return {n,honey}})()`);
  ok(r2.honey===0,'no newlyweds for other cars');
  process.exit(fails?1:0);
});
