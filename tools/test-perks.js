#!/usr/bin/env node
/* Perks from reputation, love interests and homes: tip, bribe and fine discounts, and that they show in the HUD. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const base=await E(`(()=>{const S=__G.S;S.rep=0;S.aff={};S.props={};return __G.perks()})()`);
  ok(base.tip===0&&base.bribe===0&&base.fine===0,'no perks for a newcomer');
  ok(await E(`__G.perkText()`)==='','no perk text when there are no perks');
  // tip: rank 3 (rep 40) gives +9%
  const pay=await E(`(()=>{const G=__G,S=G.S,me=G.me,d=G.paradas[3];S.rep=40;S.delivered=5;S.permit=300;S.mode='play';me.stall=null;me.x=d.x;me.y=d.y;me.vx=me.vy=0;me.pax.length=0;
    me.pax.push({dest:d,fare:100,est:60,t:200,col:'#fff',bail:0});const m0=S.money;G.updatePax(1/60);return S.money-m0})()`);
  ok(pay===109,'rank 3 adds 9% of the fare as tip (109): '+pay);
  // bribe: two friends = -20%
  const cost=await E(`(()=>{const G=__G,S=G.S,me=G.me;S.heat=1;S.pullImmune=0;S.mode='play';me.pax.length=0;S.aff={};
    G.openPull('test','cp');const c0=S.pullCost;G.closePull&&0;S.mode='play';S.pullImmune=0;
    const ids=G.MAMAS.slice(0,2).map(m=>m.id);ids.forEach(i=>S.aff[i]=60);G.openPull('test','cp');const c1=S.pullCost;
    return {c0,c1,txt:document.getElementById('pullTxt').textContent}})()`);
  ok(cost.c1===Math.round(cost.c0*0.8),'two friends cut the bribe by 20% ('+cost.c0+' -> '+cost.c1+')');
  ok(/Friends at the station: -20%/.test(cost.txt),'the dialog says why it is cheaper');
  // fine: home tier 3 = -30%
  const fine=await E(`(()=>{const G=__G,S=G.S;S.mode='play';S.money=1000;S.props={};G.bust('t');const f0=1000-S.money;
    S.mode='play';S.money=1000;G.PROPS.forEach(p=>{if(p.tier<=3)S.props[p.id]=1});S.heat=0;G.bust('t');const f1=1000-S.money;return {f0,f1}})()`);
  ok(fine.f0===300&&fine.f1===210,'home tier 3 cuts the fine by 30% (300 -> 210): '+fine.f0+' -> '+fine.f1);
  const txt=await E(`__G.perkText()`);
  ok(/Tips \+\d+%/.test(txt)&&/Fines -30%/.test(txt),'perk text lists the active perks: '+txt);
  await E(`localStorage.setItem('gta_lang','es')`);
  if(fails)process.exitCode=1;
});
