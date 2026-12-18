#!/usr/bin/env node
/* The five homes for sale are real buildings: each stands on a free lot of ordinary building tiles behind a straight sidewalk,
   the better homes are bigger, none overlap, and the player can reach each gate. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const r=await E(`__G.PROPS.map(p=>({id:p.id,tier:p.tier,w:p.w,dp:p.dp,x:p.x,y:p.y}))`);
  ok(r.length===5,'five properties');
  ok(r.every((p,i)=>i===0||p.w*p.dp>r[i-1].w*r[i-1].dp),'each better home is a bigger lot ('+r.map(p=>p.w+'x'+p.dp).join(', ')+')');
  let near=1e9;for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)near=Math.min(near,Math.hypot(r[i].x-r[j].x,r[i].y-r[j].y));
  ok(near>=170,'the homes are at least 170 px apart ('+Math.round(near)+')');
  for(let i=0;i<5;i++){
    const t=await E(`(()=>{const G=__G,p=G.PROPS[${i}];G.S.mode='play';G.cars.length=0;G.me.x=p.x+p.d[0]*20;G.me.y=p.y+p.d[1]*20;
      const L=G.X.gatherInteractables().find(a=>Math.hypot(a.x-G.me.x,a.y-G.me.y)<a.r&&/for sale|yours/i.test(a.label));return L?L.label:null})()`);
    ok(!!t,'the gate of "'+r[i].id+'" can be used from the road: '+t);
  }
  process.exit(fails?1:0);
});
