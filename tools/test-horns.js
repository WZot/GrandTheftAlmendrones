#!/usr/bin/env node
/* Horns, exhaust pipes and engines from the garage: buying and equipping, what passers-by shout, saving. Usage: node tools/test-horns.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  await E(`(()=>{const G=__G;G.S.mode='play';G.S.foot=null;G.me.stolen=null;G.me.pax.length=0})()`);
  const n=await E(`[Object.keys(__G.X.HORN_DEFS).length,Object.keys(__G.X.EXHAUST).length,Object.keys(__G.X.ENG).length].join()`);
  ok(n==='7,5,6','7 horns (1 standard + 6 special), 5 exhaust pipes and 6 engines ('+n+')');
  await E(`(()=>{const G=__G;G.S.money=3000;G.X.openGarage()})()`);
  const shop=await E(`document.getElementById('shop').textContent`);
  ok(/La Cucaracha/.test(shop)&&/Ship horn/.test(shop)&&/Rusty can/.test(shop)&&/ZIL truck V8/.test(shop)&&/Peugeot diesel/.test(shop),'the garage lists the horns, exhaust pipes and new engines');
  await E(`__G.buy('horn_cuca')`);
  ok((await E(`__G.S.horn`))==='cuca'&&(await E(`__G.S.horns.cuca`))===1&&(await E(`__G.S.money`))===3000-90,'buying a horn pays for it and equips it');
  await E(`__G.buy('horn_std')`);
  ok((await E(`__G.S.horn`))==='std'&&(await E(`__G.S.money`))===3000-90,'going back to the standard horn is free');
  await E(`__G.buy('horn_cuca')`);
  ok((await E(`__G.S.horn`))==='cuca'&&(await E(`__G.S.money`))===3000-90,'an owned horn is equipped again without paying');
  await E(`(()=>{__G.S.money=10;__G.buy('horn_air')})()`);
  ok((await E(`__G.S.horn`))==='cuca'&&!(await E(`__G.S.horns.air`)),'a horn you cannot afford is not bought');
  await E(`(()=>{__G.S.money=1000;__G.buy('exh_sport');__G.buy('eng_zil')})()`);
  ok((await E(`__G.S.exh`))==='sport'&&(await E(`__G.me.engine`))==='zil','an exhaust pipe and an engine can be bought and equipped');
  // passers-by react to the special horn
  await E(`(()=>{const G=__G;G.S.horn='ship';G.S.hornSayT=0;G.S.anim=100;G.peds.length=0;G.fx.length=0;G.peds.push({x:G.me.x+40,y:G.me.y,st:'walk',dx:1,dy:0});G.X.hornReact()})()`);
  const say=await E(`JSON.stringify(__G.fx.filter(f=>f.k==='text').map(f=>f.txt))`);
  ok(JSON.parse(say).length===1&&(await E(`__G.X.HORN_DEFS.ship.say`)).includes(JSON.parse(say)[0]),'a pedestrian shouts a ship-horn line when you honk');
  ok((await E(`__G.X.hornText()`))==='¡BUUUUM!','the text over the car follows the horn');
  // save and load
  const rt=await E(`(()=>{const G=__G;G.S.mode='play';G.S.horns.ship=1;const a=G.snapshot();const r=[a.S.horn,a.S.exh,Object.keys(a.S.horns).sort().join(),a.me.engine];G.loadGame(G.prepareSave(a));return r.concat([G.S.horn,G.S.exh,Object.keys(G.S.horns).sort().join(),G.me.engine])})()`);
  ok(rt[0]===rt[4]&&rt[1]===rt[5]&&rt[2]===rt[6]&&rt[3]===rt[7]&&rt[0]==='ship','horn, exhaust, owned horns and the engine survive a save and load ('+rt.slice(0,4).join('/')+')');
  const bad=await E(`(()=>{const G=__G;const a=G.snapshot();a.S.horn='<script>';a.S.exh='nope';a.S.horns={cuca:1,evil:1};G.loadGame(G.prepareSave(a));return [G.S.horn,G.S.exh,Object.keys(G.S.horns).sort().join()].join('|')})()`);
  ok(bad==='std|std|cuca,std','a save with unknown horn or exhaust names falls back to the standard ones ('+bad+')');
  process.exit(fails?1:0);
});
