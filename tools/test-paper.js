#!/usr/bin/env node
/* The street vendors (peanuts, guarapo, cigars, newspaper) and the newspaper "El Mensajero de La Habana": a small daily and a bigger
   weekend edition; the end-of-day totals and the bulletin log are saved. Usage: node tools/test-paper.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  await E(`(()=>{const G=__G;G.S.mode='play';G.S.foot=null;G.me.pax.length=0})()`);
  const cnt=t=>E(`__G.NPCS.filter(n=>n.type==='${t}').length`);
  ok((await cnt('peanuts'))>=2&&(await cnt('guarapo'))>=2&&(await cnt('cigar'))>=2&&(await cnt('paper'))>=2,'the four kinds of street vendors are on the sidewalks');
  ok(await E(`(()=>{const G=__G;return G.X.paperIsWeekend(6)&&G.X.paperIsWeekend(7)&&!G.X.paperIsWeekend(1)&&!G.X.paperIsWeekend(8)})()`),'day 6 and 7 are Saturday and Sunday; day 1 is a Monday');
  // the day rolls over: the end-of-day totals are stored
  const d0=await E(`__G.S.dl.length`);
  await E(`(()=>{const G=__G;G.S.delivered=7;G.S.earned=120;G.S.clock+=15*24*2.2;G.X.paperTick()})()`);
  ok((await E(`__G.S.dl.length`))>d0&&(await E(`__G.S.dayLast`))===(await E(`__G.X.dayNo()`)),'a new day stores the totals of the day that ended');
  // issues
  const iss=d=>E(`__G.X.paperIssue(${d})`);
  const wk=await iss(6),dy=await iss(2);
  ok(/class="sheet wk"/.test(wk)&&/Weekend edition/.test(wk)&&/Horoscope/.test(wk)&&/Letters to the editor/.test(wk),'the weekend edition is bigger: letters, horoscope, drivers of the week');
  ok(/class="sheet"/.test(dy)&&/Daily edition/.test(dy)&&!/Letters to the editor/.test(dy)&&dy.length<wk.length*0.7,'the daily paper is small');
  ok(await iss(6)===wk,'the same issue reads the same every time');
  await E(`__G.X.paperLog('Choque en la calle. Una grúa va en camino.','A crash in the street. A tow truck is on its way.')`);
  const day=await E(`__G.X.dayNo()`);
  ok((await iss(day+1)).includes('A crash in the street'),'a radio bulletin becomes news in the paper');
  await E(`__G.X.CH.name='<img src=x onerror=alert(1)>'`);
  ok(!/<img/.test(await iss(day+1))&&!/<img/.test(await iss(day+5)),'a player name with HTML cannot get into the page');
  await E(`__G.X.CH.name='Pepe'`);
  // buying
  await E(`(()=>{const G=__G;G.S.money=50;G.S.paperD=0;G.X.paperTalk(G.NPCS.find(n=>n.type==='paper'))})()`);
  await E(`document.querySelector('#tkBtns button').click()`);
  ok((await E(`__G.S.mode`))==='paper'&&!(await E(`document.getElementById('paper').classList.contains('hidden')`))&&(await E(`__G.S.paperD`))===day,'buying a paper opens it');
  ok((await E(`__G.S.money`))<50,'the paper costs money');
  for(const t of ['keyDown','keyUp'])await page.send('Input.dispatchKeyEvent',{type:t,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await page.sleep(100);
  ok((await E(`__G.S.mode`))==='play'&&(await E(`document.getElementById('paper').classList.contains('hidden')`)),'Esc closes the paper');
  // vendors
  await E(`(()=>{const G=__G;G.S.money=50;G.S.cigar=0;G.X.vendorTalk(G.NPCS.find(n=>n.type==='cigar'))})()`);
  await E(`document.querySelector('#tkBtns button').click()`);
  ok((await E(`__G.S.cigar`))===1,'a cigar can be bought');
  const cost=await E(`(()=>{const G=__G;G.S.heat=2;G.S.mode='play';G.S.pullImmune=0;G.S.cigar=0;G.X.openPull('t','cp');const full=G.S.pullCost;G.S.mode='play';document.getElementById('pull').classList.add('hidden');G.S.cigar=1;G.X.openPull('t','cp');const half=G.S.pullCost;G.S.mode='play';document.getElementById('pull').classList.add('hidden');return [full,half,G.S.cigar]})()`);
  ok(cost[1]<cost[0]&&cost[1]>=Math.floor(cost[0]/2)-1&&cost[2]===0,'a cigar halves the next bribe and is used up ('+cost[0]+' to '+cost[1]+')');
  await E(`(()=>{const G=__G;G.S.mode='play';G.S.money=50;G.me.brk=40;G.X.vendorTalk(G.NPCS.find(n=>n.type==='guarapo'))})()`);
  await E(`document.querySelector('#tkBtns button').click()`);
  ok((await E(`__G.me.brk`))<40&&(await E(`__G.S.treat`))>0,'guarapo cools the engine and raises tips');
  await E(`(()=>{const G=__G;G.S.mode='play';G.S.money=50;G.S.wps.length=0;G.paradas.forEach(p=>{if(!p.q.length)p.q.push({x:p.x,y:p.y,state:'wait'})});G.me.x=100;G.me.y=100;G.X.vendorTalk(G.NPCS.find(n=>n.type==='peanuts'))})()`);
  await E(`document.querySelector('#tkBtns button').click()`);
  ok((await E(`__G.S.wps.length`))===1,'peanuts put a waiting fare on the map');
  // save round trip
  const rt=await E(`(()=>{const G=__G;G.S.mode='play';const a=G.snapshot();const n=[a.S.dl.length,a.S.plog.length,a.S.paperD];G.loadGame(G.prepareSave(a));return n.concat([G.S.dl.length,G.S.plog.length,G.S.paperD])})()`);
  ok(rt[0]>0&&rt[1]>0&&rt[0]===rt[3]&&rt[1]===rt[4]&&rt[2]===rt[5],'the day totals, the bulletins and the bought paper survive a save and load');
  process.exit(fails?1:0);
});
