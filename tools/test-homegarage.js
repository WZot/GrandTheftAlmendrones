#!/usr/bin/env node
/* The garage in the yard of an owned home: a stolen car can be parked there (casa 1, casona 2, villa 4 cars), it is out of the world
   (safe), the cars kept at one home are fetched there only, Chicho's car park does not count them, and they survive a save.
   Usage: node tools/test-homegarage.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e),J=async e=>JSON.parse(await E(`JSON.stringify(${e})`));
  const btn=n=>E(`(()=>{const b=[...document.querySelectorAll('#tkBtns button')].find(b=>b.textContent.includes(${JSON.stringify(n)}));if(!b||b.disabled)return false;b.click();return true})()`);
  const steal=async()=>E(`(()=>{const G=__G,S=G.S;S.mode='play';S.foot=null;const e=G.X.parkedEntry(G.me.x+40,G.me.y,0,G.X.carSprite({t:'alm',col:'#3a8a6a',seed:4,rust:0}),{t:'alm',col:'#3a8a6a',locked:false,alarm:false});G.cars.push(e);G.stealCar(e);G.me.pax.length=0})()`);
  const enter=async id=>E(`(()=>{const G=__G,p=G.PROPS.find(p=>p.id==='${id}');G.S.props[p.id]=1;G.setPropBays();const y=G.propYard(p);G.S.mode='play';G.S.foot=null;G.me.x=y.x;G.me.y=y.y;G.me.vx=G.me.vy=0;
    const a=G.X.gatherInteractables().find(a=>Math.hypot(a.x-G.me.x,a.y-G.me.y)<a.r&&/garage/.test(a.label));if(!a)return null;return a.label})()`);
  /* not owned: no garage there */
  ok(await E(`(()=>{const G=__G,p=G.PROPS.find(p=>p.id==='casa');G.S.props={};G.setPropBays();const y=G.propYard(p);G.me.x=y.x;G.me.y=y.y;return !G.X.gatherInteractables().some(a=>/garage/.test(a.label)&&Math.hypot(a.x-y.x,a.y-y.y)<2)})()`),'no yard garage for a home you do not own');
  /* casa: one place */
  await steal();
  const lab=await enter('casa');
  ok(lab&&/garage/.test(lab),'the yard of the casa offers a garage ('+lab+')');
  await E(`(()=>{const G=__G,p=G.PROPS.find(p=>p.id==='casa');G.homeGarage(p)})()`);
  ok(await btn('Park this'),'park the stolen car at the casa');
  ok((await J(`__G.S.stash.filter(v=>v.home==='casa').length`))===1&&(await E(`__G.me.stolen`))===null,'it is stored at the casa and the player is back in the own car');
  await steal();await enter('casa');
  await E(`(()=>{const G=__G;G.homeGarage(G.PROPS.find(p=>p.id==='casa'))})()`);
  ok(!(await btn('Park this')),'the casa keeps only one car');
  /* Chicho's car park does not count the home car */
  ok((await E(`__G.X.shopRows().some(r=>/Car park \\(0\\/6/.test(r.sec||''))`)),"Chicho's car park does not count cars kept at a home");
  /* fetch it */
  await E(`(()=>{const G=__G;G.S.mode='play';G.S.foot=null;G.homeGarage(G.PROPS.find(p=>p.id==='casa'))})()`);
  ok(await btn('Fetch the'),'fetch the car from the casa');
  ok(await E(`__G.cars.some(c=>c.mine&&c.t==='alm'&&Math.hypot(c.x-__G.propYard(__G.PROPS.find(p=>p.id==='casa')).x,c.y-__G.propYard(__G.PROPS.find(p=>p.id==='casa')).y)<40)`),'it waits in the yard');
  ok((await J(`__G.S.stash.length`))===0,'and leaves the stash');
  /* villa holds four, a save keeps them */
  for(let k=0;k<4;k++){await E(`(()=>{__G.cars.length=0;__G.S.stash=__G.S.stash.slice()})()`);await steal();await enter('villa');await E(`(()=>{const G=__G;G.homeGarage(G.PROPS.find(p=>p.id==='villa'))})()`);await btn('Park this')}
  ok((await J(`__G.S.stash.filter(v=>v.home==='villa').length`))===4,'the villa keeps four cars');
  const back=await J(`(()=>{const G=__G,a=JSON.parse(JSON.stringify(G.snapshot()));G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))));return G.S.stash.filter(v=>v.home==='villa').length})()`);
  ok(back===4,'the cars kept at the villa survive a save and load');
  process.exit(fails?1:0);
});
