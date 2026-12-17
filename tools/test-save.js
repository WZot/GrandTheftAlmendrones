#!/usr/bin/env node
/* Save system tests: round trip, and a fuzz run on the loader. Usage: node tools/test-save.js */
const run=require('./headless');
run(async page=>{
  await page.open();
  let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
  /* 1. snapshot -> sanitize -> load -> snapshot is stable, also with a stolen car and parked own car */
  await page.eval(`(()=>{const G=__G;G.S.money=777;G.S.rep=33;G.me.fuel=41;G.me.brk=12;G.toggleFoot();const c=G.cars.find(c=>c.kind==='parked'&&!c.locked);G.S.foot.x=c.x+12;G.S.foot.y=c.y+10;G.toggleFoot()})()`);
  const rt=await page.eval(`(()=>{const G=__G,a=JSON.parse(JSON.stringify(G.snapshot()));G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))));const b=JSON.parse(JSON.stringify(G.snapshot()));
    const diff=[];for(const k of ['S','me','veh','myCar']){const x=JSON.stringify(a[k]),y=JSON.stringify(b[k]);if(x!==y)diff.push(k)}return JSON.stringify(diff)})()`);
  ok(rt==='[]','round trip with a stolen car keeps S, me, veh and myCar ('+rt+')');
  /* 1a. rival drivers keep their stats through a save and load */
  const rvs=JSON.parse(await page.eval(`(()=>{const G=__G,rv=G.cars.filter(c=>c.kind==='rival');rv.forEach((c,i)=>{if(!c.st)G.X.initRival(c);c.st.fares=5+i;c.st.earn=100+i*7;c.st.stolen=i;c.st.top=88;c.st.t=321});
    const before=rv.map(c=>JSON.stringify(c.st));const a=JSON.parse(JSON.stringify(G.snapshot()));G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))));
    const after=G.cars.filter(c=>c.kind==='rival').map(c=>JSON.stringify(c.st));return JSON.stringify({n:before.length,same:before.join()===after.join()})})()`));
  ok(rvs.n>0&&rvs.same,'rival names, fares and earnings survive a save and load ('+rvs.n+' rivals)');
  /* 1b. passengers and every mission survive a round trip, and the restored points still work */
  const ms=JSON.parse(await page.eval(`(()=>{const G=__G,X=G.X,out=[];
    const snap=()=>JSON.stringify({m:G.missionSnap(),p:G.paxSnap()});
    const reload=()=>{const a=JSON.parse(JSON.stringify(G.snapshot()));G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))))};
    for(const id of Object.keys(X.MD).concat(['rom'])){
      try{G.S.mode='play';G.S.mission=null;G.S.mpts=[];G.me.pax=[];
        if(id==='rom'){X.startRomMission(X.MAMAS[0])}else X.startMission(id);
        const M=G.S.mission,d=M.d;
        // some progress
        if(id==='gas')d.cans=2;if(id==='blackout'){d.tl=77;X.MPT.pkg(G.S.mpts[0])}if(id==='pig'){X.MPT.pigyard(G.S.mpts[0]);d.anx=33}
        if(id==='party'){d.items.rum=true;d.items.ice=true;d.iceT=40}if(id==='repair'){X.MPT.part(G.S.mpts[0])}if(id==='wifi'){d.dl=900;d.tl=150}
        if(id==='chicken'){X.MPT.clue(G.S.mpts[0]);}
        if(id==='rom'){const p=G.S.mpts[0];p.fn&&0}
        G.me.pax.push(...(id==='pig'?[]:[{dest:X.paradas[3],fare:40,est:60,t:5,col:'#ffd166',bail:0}]));
        const before=snap();reload();const after=snap();
        const ptsOk=G.S.mpts.every(o=>typeof o.fn==='function'&&X.MPT[o.kind]);
        out.push({id,same:before===after,ptsOk,pts:G.S.mpts.length});
      }catch(e){out.push({id,err:String(e).slice(0,100)})}}
    return JSON.stringify(out)})()`));
  for(const r of ms)ok(r.same&&r.ptsOk&&!r.err,'mission '+r.id+' round trip ('+(r.err||r.pts+' points')+')');
  /* 1c. missions can be finished after loading (the restored points are live) */
  const fin=JSON.parse(await page.eval(`(async()=>{const G=__G,X=G.X,out={};const sleep=t=>new Promise(r=>setTimeout(r,t));
    const reload=()=>{const a=JSON.parse(JSON.stringify(G.snapshot()));G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))))};
    const fresh=()=>{G.S.mode='play';G.S.mission=null;G.S.mpts=[];G.S.done={};G.me.pax=[]};
    fresh();X.startMission('gas');G.S.mission.d.cans=2;reload();G.S.mpts[0].fn();await sleep(100);document.querySelectorAll('#tkBtns button')[0].click();await sleep(300);out.gas=!!G.S.done.gas;
    fresh();X.startMission('blackout');X.MPT.pkg(G.S.mpts[0]);reload();G.S.mpts[0].fn();out.blackout=!!G.S.done.blackout;
    fresh();X.startMission('repair');for(let i=0;i<3;i++)X.MPT.part(G.S.mpts[0]);reload();G.S.mpts[0].fn();out.repair=!!G.S.done.repair;
    fresh();X.startMission('party');const d=G.S.mission.d;['rum','ice','music','food'].forEach(k=>d.items[k]=true);d.iceT=50;reload();G.S.mpts.find(o=>o.kind==='house').fn();out.party=!!G.S.done.party;
    fresh();X.startRomMission(X.MAMAS.find(m=>m.quest==='flowers')||X.MAMAS[0]);G.S.money=500;const m0=X.MAMAS.find(m=>m.quest==='flowers');
    return JSON.stringify(out)})()`));
  for(const k in fin)ok(fin[k],'finish '+k+' after loading');
  /* 2. fuzz: mutate a valid save in many ways; loading must never throw or leave non-finite numbers, and the game must keep ticking */
  const res=JSON.parse(await page.eval(`(()=>{
    const G=__G;const base=JSON.parse(JSON.stringify(G.snapshot()));let seed=12345;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
    const evil=[null,undefined,NaN,Infinity,-Infinity,1e308,-1e308,'<img src=x onerror=alert(1)>',{},[],true,'',0,-1,'__proto__',{__proto__:{x:1}}];
    const paths=[];(function walk(o,p){if(o&&typeof o==='object')for(const k of Object.keys(o)){paths.push(p.concat(k));walk(o[k],p.concat(k))}})(base,[]);
    let thrown=0,rejected=0,loaded=0,bad=[];
    for(let i=0;i<400;i++){
      const d=JSON.parse(JSON.stringify(base));
      for(let m=0;m<1+Math.floor(rnd()*4);m++){const p=paths[Math.floor(rnd()*paths.length)];let o=d;try{for(let j=0;j<p.length-1;j++)o=o[p[j]];
        const r=rnd();if(r<.15)delete o[p[p.length-1]];else o[p[p.length-1]]=evil[Math.floor(rnd()*evil.length)]}catch(e){}}
      let s;try{s=G.prepareSave(d)}catch(e){thrown++;bad.push('prepare:'+e.message);continue}
      if(!s){rejected++;continue}
      try{G.loadGame(s);loaded++;
        const chk=(o,pre)=>{for(const k in o){const v=o[k];if(typeof v==='number'&&!isFinite(v))bad.push(pre+k+'='+v);else if(v&&typeof v==='object'&&pre.length<20)chk(v,pre+k+'.')}};
        chk(G.S,'S.');chk(G.me,'me.')}catch(e){thrown++;bad.push('load:'+e.message)}}
    return JSON.stringify({thrown,rejected,loaded,bad:[...new Set(bad)].slice(0,6)})})()`));
  ok(res.thrown===0,'fuzz: no exceptions in '+(res.loaded+res.rejected+res.thrown)+' mutated saves ('+res.loaded+' loaded, '+res.rejected+' rejected)');
  ok(res.bad.length===0,'fuzz: no NaN or infinite numbers after loading'+(res.bad.length?' '+JSON.stringify(res.bad):''));
  await page.sleep(2500);
  ok(await page.eval("Number.isFinite(__G.me.x)&&Number.isFinite(__G.me.y)&&__G.S.mode!==undefined"),'game still runs after the fuzz loads');
  console.log(fails?fails+' failed':'all passed');if(fails)throw new Error('save tests failed');
});
