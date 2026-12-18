#!/usr/bin/env node
/* Parque Zoológico: the eighth park exists with four fenced pens, the fence is solid, the paths are open, the zoo is a
   taxi landmark, and the zoo keeper sells peanuts. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const z=await E(`(()=>{const G=__G,z=G.PARKS.find(p=>p.kind==='zoo');if(!z)return null;
    const fence=z.pens.every(p=>{for(let x=p.x0;x<=p.x1;x++)if(G.tileAt(x,p.y0)!==G.T.WALL||G.tileAt(x,p.y1)!==G.T.WALL)return false;return true});
    const inner=z.pens.every(p=>G.tileAt(p.x0+1,p.y0+1)===G.T.GRASS);
    const pathOpen=[0,1].every(k=>G.tileAt(z.xm+k,z.y0+8)===G.T.PLAZA)&&[0,1].every(k=>G.tileAt(z.x0+5,z.ym+k)===G.T.PLAZA);
    const lm=G.X.paradas.find(p=>p.name==='Parque Zoológico'&&p.lm);
    const keeper=G.X.NPCS.find(n=>n.type==='zoo');
    return {n:G.PARKS.length,zi:G.PARKS.indexOf(z),north:G.PARKS.slice(8).every(p=>p.y1<3*14),name:z.name,pens:z.pens.map(p=>p.animal),fence,inner,pathOpen,lm:!!lm,lmSide:lm&&G.tileAt(lm.tx,lm.ty)===G.T.SIDE,keeper:!!keeper,kt:keeper&&G.tileAt(Math.floor(keeper.x/16),Math.floor(keeper.y/16))}})()`);
  ok(z&&z.n===11&&z.name==='Parque Zoológico'&&z.zi===7&&z.north,'the map has eleven parks: the zoo is the eighth, and three more lie in the north (two parks and the palace)');
  ok(z&&z.pens.join()==='elephant,giraffe,flamingo,monkey','four pens: '+(z&&z.pens.join(', ')));
  ok(z&&z.fence&&z.inner,'each pen has a solid fence ring around grass');
  ok(z&&z.pathOpen,'the main paths are open plaza');
  ok(z&&z.lm&&z.lmSide,'the zoo gate is a taxi landmark on a sidewalk');
  ok(z&&z.keeper&&z.kt===5,'the zoo keeper stands on the path (tile type '+(z&&z.kt)+')');
  // keeper dialogue and peanuts
  const talk=await E(`(()=>{const G=__G,S=G.S;S.mode='play';S.money=50;G.X.npcTalk(G.X.NPCS.find(n=>n.type==='zoo'));return [...document.querySelectorAll('#tkBtns button')].map(b=>b.textContent)})()`);
  ok(talk.length===3&&/peanuts/i.test(talk[0]),'the keeper offers peanuts, a story and leaving: '+talk.join(' | '));
  await E(`document.querySelector('#tkBtns button').click()`);await page.sleep(100);
  ok(await E(`__G.S.money`)===47,'peanuts cost $3');
  const missing=await E(`__G.ZOO_FEED.filter(l=>!__G.STR_ES[l])`);
  ok(missing.length===0,'every feeding line has a Spanish text');
  if(fails)process.exitCode=1;
});
