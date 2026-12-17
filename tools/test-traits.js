#!/usr/bin/env node
/* Passenger personalities: talker, drunk and informer. Checks the pay rules, the sickness and tip-off rules, that
   traits survive a save, that a bad trait in a save is dropped, and that every talker line has a Spanish version. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  // helper: put a passenger aboard at its stop, run one update, return the money change
  await E(`window.__ride=(trait,pre)=>{const G=__G,S=G.S,me=G.me,d=G.paradas[3];S.delivered=5;S.permit=300;S.heat=0;S.mode='play';
    me.stall=null;me.x=d.x;me.y=d.y;me.vx=me.vy=0;me.pax.length=0;
    me.pax.push({dest:d,fare:40,est:60,t:200,col:'#fff',bail:0,trait,rough:0});
    if(pre)pre(me.pax[0]);const m0=S.money;G.updatePax(1/60);return {gain:S.money-m0,left:me.pax.length}}`);
  const plain=await E(`__ride(undefined)`);
  ok(plain.gain===40&&plain.left===0,'ordinary passenger pays the fare (40): '+plain.gain);
  const talk=await E(`__ride('talker')`);
  ok(talk.gain===52,'smooth ride with a talker pays fare + 30% (52): '+talk.gain);
  const talkR=await E(`__ride('talker',p=>{p.rough=60})`);
  ok(talkR.gain===40,'rough ride with a talker pays the plain fare: '+talkR.gain);
  const inf=await E(`__ride('informer')`);
  ok(inf.gain===54,'clean ride with an informer pays fare + 35% (54): '+inf.gain);
  const dr=await E(`__ride('drunk')`);
  ok(dr.gain===40,'smooth ride with a drunk pays the fare: '+dr.gain);
  // drunk: crash makes them sick
  const sick=await E(`(()=>{const G=__G,S=G.S,me=G.me,d=G.paradas[3];S.delivered=5;me.x=d.x+400;me.y=d.y;me.vx=me.vy=0;me.pax.length=0;
    me.pax.push({dest:d,fare:40,est:60,t:200,col:'#fff',bail:0,trait:'drunk',rough:0});
    const m0=S.money;G.paxJolt(90);G.updateTraits(1/60);const wasSick=!!me.pax[0].sick;const cost=m0-S.money;
    me.x=d.x;me.y=d.y;const m1=S.money;G.updatePax(1/60);return {wasSick,cost,gain:S.money-m1}})()`);
  ok(sick.wasSick&&sick.cost===8,'a hard crash makes a drunk sick and costs $8 cleaning: '+JSON.stringify(sick));
  ok(sick.gain===20,'a sick drunk pays half fare (20): '+sick.gain);
  // informer: offence for 4+ seconds
  const snitch=await E(`(()=>{const G=__G,S=G.S,me=G.me,d=G.paradas[3];S.delivered=5;S.permit=0;S.heat=0;me.x=d.x+400;me.y=d.y;me.vx=me.vy=0;me.pax.length=0;
    me.pax.push({dest:d,fare:40,est:60,t:0,col:'#fff',bail:0,trait:'informer',rough:0});
    for(let i=0;i<50;i++)G.updateTraits(0.1);return {left:me.pax.length,heat:S.heat}})()`);
  ok(snitch.left===0&&snitch.heat>=2,'an informer reports you after 4 s without a permit (leaves, heat '+snitch.heat+')');
  const fine=await E(`(()=>{const G=__G,S=G.S,me=G.me,d=G.paradas[3];S.permit=300;S.heat=0;me.pax.length=0;
    me.pax.push({dest:d,fare:40,est:60,t:0,col:'#fff',bail:0,trait:'informer',rough:0});
    for(let i=0;i<60;i++)G.updateTraits(0.1);return {left:me.pax.length,heat:S.heat}})()`);
  ok(fine.left===1&&fine.heat===0,'an informer stays quiet when you drive legally');
  // roll gating and share
  const roll=await E(`(()=>{const S=__G.S;S.delivered=0;let a=0;for(let i=0;i<500;i++){const t=__G.rollTrait();if(t&&t!=="free")a++}S.delivered=10;let b=0;for(let i=0;i<4000;i++)if(__G.rollTrait())b++;return {a,share:b/4000}})()`);
  ok(roll.a===0,'no traits except freelancers before the third delivered fare');
  ok(roll.share>0.42&&roll.share<0.54,'about half of fares get a trait ('+roll.share.toFixed(2)+')');
  // save round trip and sanitizing
  const sv=await E(`(()=>{const G=__G,me=G.me;me.pax.length=0;const d=G.paradas[5];
    me.pax.push({dest:d,fare:30,est:50,t:3,col:'#abcdef',bail:0,trait:'drunk',rough:0});
    const s=JSON.parse(JSON.stringify(G.snapshot()));const t=JSON.parse(JSON.stringify(s));G.loadGame(G.prepareSave(t));const a=me.pax[0]&&me.pax[0].trait;
    const bad=JSON.parse(JSON.stringify(s));bad.pax[0].trait='<img src=x>';G.loadGame(G.prepareSave(bad));const b=me.pax[0]&&me.pax[0].trait;return {a,b}})()`);
  ok(sv.a==='drunk','trait survives save and load');
  ok(sv.b===undefined,'an unknown trait in a save is dropped');
  const miss=await E(`__G.TALK_LINES.filter(l=>!__G.STR_ES[l])`);
  ok(miss.length===0,'every talker line has a Spanish text'+(miss.length?': '+miss.join(' | '):''));
  if(fails)process.exitCode=1;
});
