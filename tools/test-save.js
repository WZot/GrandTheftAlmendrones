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
