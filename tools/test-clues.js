#!/usr/bin/env node
/* Mission markers must never stand on a character: the chicken mission's clue points (and every other rsp() point) keep 90 px away
   from NPCs and properties, and where a marker and a character do overlap the marker wins the E key. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const r=JSON.parse(await E(`(()=>{const G=__G,X=G.X;let close=0,n=0;
    for(let i=0;i<600;i++){const p=X.rsp(200,2800);n++;if(G.NPCS.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<90))close++}
    return JSON.stringify({n,close})})()`));
  ok(r.close===0,'600 random mission spots, none within 90 px of an NPC ('+r.close+')');
  /* a clue exactly on Tia Caridad: the E target is the clue */
  const z=await E(`(()=>{const G=__G,X=G.X,n=G.NPCS.find(q=>q.name==='Tía Caridad');G.S.mode='play';
    G.S.mission={id:'chicken',stage:1,d:{names:['a','b','c'],lines:['x','y','z']}};
    X.mkPt('clue',{x:n.x,y:n.y},'Abuelo Pepe',{i:2});G.me.x=n.x+4;G.me.y=n.y+4;G.me.vx=G.me.vy=0;
    const list=X.gatherInteractables();const near=list.filter(i=>Math.hypot(i.x-n.x,i.y-n.y)<1);return near[0].label+'|'+near.length})()`);
  ok(/^Abuelo Pepe\|2$/.test(z),'a clue on top of an NPC is listed first and wins ('+z+')');
  /* after the third clue the chicken has a search area that stays near her */
  const h=JSON.parse(await E(`(()=>{const G=__G,X=G.X;G.S.mission=null;G.S.mpts=[];X.startMission('chicken');X.nextClue(3);const c=G.S.mission.d.chicken;
    const a=Math.hypot(c.hx-c.x,c.hy-c.y);for(let i=0;i<60*40;i++)G.update(1/60);return JSON.stringify({a,b:Math.hypot(c.hx-c.x,c.hy-c.y),stage:G.S.mission&&G.S.mission.stage})})()`));
  ok(h.a<100&&h.b<110,'the lost chicken has a search ring around her that follows her ('+Math.round(h.a)+' px, then '+Math.round(h.b)+' px)');
  if(fails)process.exitCode=1;
});
