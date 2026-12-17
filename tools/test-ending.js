#!/usr/bin/env node
/* The ending: Don Aurelio appears after the win, the farewell tour has four stops, it survives a save, and the last stop
   pays, shows the epilogue and removes him. Also checks the Spanish texts. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  ok(await E(`!__G.X.NPCS.some(n=>n.mid==='last')`),'Don Aurelio is not in the city before the win');
  await E(`(()=>{const S=__G.S;S.won=true;__G.ensureAurelio()})()`);
  ok(await E(`__G.X.NPCS.some(n=>n.mid==='last'&&n.name==='Don Aurelio')`),'Don Aurelio appears once the game is won');
  await E(`__G.ensureAurelio()`);
  ok(await E(`__G.X.NPCS.filter(n=>n.mid==='last').length`)===1,'only one Don Aurelio');
  // start the tour
  await E(`(()=>{const S=__G.S;S.mode='play';S.mission=null;S.mpts=[];__G.X.npcTalk(__G.X.NPCS.find(n=>n.mid==='last'))})()`);
  const offer=await E(`({name:document.getElementById('tkName').textContent,btn:document.querySelector('#tkBtns button').textContent})`);
  ok(/Don Aurelio/.test(offer.name)&&/Accept/.test(offer.btn),'talking to Don Aurelio offers the mission ('+offer.name+')');
  await E(`document.querySelector('#tkBtns button').click()`);await page.sleep(150);
  const st=await E(`({id:__G.S.mission.id,pts:__G.S.mpts.map(p=>p.kind)})`);
  ok(st.id==='last'&&st.pts.length===1&&st.pts[0]==='laststop','the tour starts with one stop marker');
  const go=async()=>{await E(`(()=>{const S=__G.S,me=__G.me,p=S.mpts[0];me.x=p.x;me.y=p.y;me.vx=me.vy=0;S.mode='play';p.fn()})()`);await page.sleep(150)};
  const press=async()=>{await E(`document.querySelector('#tkBtns button').click()`);await page.sleep(200)};
  await go();
  const s1=await E(`({stage:__G.S.mission.stage,pts:__G.S.mpts.length,mode:__G.S.mode,txt:document.getElementById('tkText').textContent})`);
  ok(s1.stage===1&&s1.pts===1&&s1.mode==='talk'&&/1961/.test(s1.txt),'stop 1 shows his line and creates stop 2');
  await press();
  // save in the middle
  const mid=await E(`(()=>{const G=__G;const a=JSON.parse(JSON.stringify(G.snapshot()));G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))));return {id:G.S.mission&&G.S.mission.id,stage:G.S.mission&&G.S.mission.stage,pts:G.S.mpts.map(p=>p.kind),aur:G.X.NPCS.some(n=>n.mid==='last')}})()`);
  ok(mid.id==='last'&&mid.stage===1&&mid.pts.join()==='laststop'&&mid.aur,'the tour and Don Aurelio survive a save and load');
  await go();await press();await go();await press();
  const s3=await E(`({stage:__G.S.mission.stage,pts:__G.S.mpts.length})`);
  ok(s3.stage===3&&s3.pts===1,'after three stops the last stop is up');
  const money0=await E(`__G.S.money`);
  await go();await press();await page.sleep(1200);
  const end=await E(`({ended:__G.S.ended,done:!!__G.S.done.last,mission:__G.S.mission,mode:__G.S.mode,money:__G.S.money,h:document.getElementById('winH').textContent,hidden:document.getElementById('win').classList.contains('hidden'),paras:document.querySelectorAll('#winTxt p').length,aur:__G.X.NPCS.some(n=>n.mid==='last')})`);
  ok(end.ended&&end.done&&end.mission===null,'the last stop finishes the mission and marks the ending');
  ok(end.money-money0===300,'the reward is $300 ('+(end.money-money0)+')');
  ok(end.h==='FIN'&&!end.hidden&&end.paras>=7,'the epilogue is shown ('+end.paras+' paragraphs)');
  ok(!end.aur,'Don Aurelio has left');
  // reload: ending state persists and he does not come back
  const re=await E(`(()=>{const G=__G;const a=JSON.parse(JSON.stringify(G.snapshot()));G.loadGame(G.prepareSave(JSON.parse(JSON.stringify(a))));return {ended:G.S.ended,aur:G.X.NPCS.some(n=>n.mid==='last')}})()`);
  ok(re.ended===true&&!re.aur,'the ending persists in a save and he does not return');
  // Spanish
  const miss=await E(`__G.LAST_LINES.filter(l=>!__G.STR_ES[l])`);
  ok(miss.length===0,'every Aurelio line has a Spanish text'+(miss.length?': '+miss.length+' missing':''));
  await E(`localStorage.setItem('gta_lang','es')`);
  await page.goto(require('path').resolve(process.env.GAME_FILE||__dirname+'/../gta.html').replace(/^/,'file://'));
  await E(`document.getElementById('startBtn').click()`);await page.sleep(300);
  const es=await E(`__G.epilogue().join(' ')`);
  ok(!/\bthe\b|\bwas\b|\bnever\b/.test(es.replace(/<[^>]*>/g,'')),'the epilogue is in Spanish: '+es.slice(0,70)+'…');
  await E(`localStorage.clear()`);
  if(fails)process.exitCode=1;
});
