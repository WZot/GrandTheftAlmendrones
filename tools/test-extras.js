#!/usr/bin/env node
/* Extra radio stations (each one plays without throwing), Radio Macuto gossip, the horn, the rubber duck (ten honks in a row),
   the hidden spot and the zoom in whole 5% steps. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const key=async(code,vk)=>{await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:code,code,windowsVirtualKeyCode:vk});await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:code,code,windowsVirtualKeyCode:vk})};
  /* stations */
  const names=JSON.parse(await E(`JSON.stringify(__G.STATIONS.map(s=>s.name))`));
  ok(names.length>=13&&names.some(n=>/Macuto/.test(n))&&names.some(n=>/Jazz/.test(n))&&names.some(n=>/Rock/.test(n)),'there are '+names.length+' stations, including Radio Macuto');
  const r=await E(`(()=>{const G=__G;let n=0,bad=[];
    for(let i=1;i<G.STATIONS.length;i++){const st=G.STATIONS[i];if(!st.bpm)continue;
      try{for(let s=0;s<64;s++){G.X.playMore&&0;}}catch(e){bad.push(i)}n++}
    return JSON.stringify({n,bad})})()`);
  /* play every music station for a while through the real sequencer */
  await E(`window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR',key:'r'}))`);
  const errs0=page.errors.length;
  for(let i=1;i<names.length;i++){await E(`__G.S.station=${i};1`);await page.sleep(250)}
  ok(page.errors.length===errs0,'every station plays without script errors');
  /* macuto gossip */
  await E(`__G.S.station=__G.STATIONS.findIndex(s=>s.talk);__G.S.ticker=null;__G.X.updateMacuto(100);1`);
  const tk=await E(`__G.S.ticker?__G.S.ticker.en:''`);
  ok(tk.length>20,'Radio Macuto reads a gossip bulletin ('+tk.slice(0,50)+'…)');
  await E(`__G.S.station=1;__G.S.ticker=null;1`);
  /* duck: nine honks do nothing, the tenth brings the duck */
  for(let i=0;i<9;i++)await key('KeyH',72);
  ok(!(await E(`!!__G.S.duck`)),'nine honks in a row: no duck yet');
  await key('KeyH',72);
  ok(await E(`!!__G.S.duck`),'the tenth honk brings the rubber duck');
  const snap=JSON.parse(await E(`JSON.stringify(__G.snapshot().S.duck)`));
  ok(snap===1,'the duck is saved');
  /* hidden spot */
  const sp=JSON.parse(await E(`JSON.stringify(__G.X.secretSpot())`));
  ok(sp&&sp.x>0,'the hidden spot has a position');
  const m0=await E(`__G.S.money`);
  await E(`__G.X.readSecret()`);
  ok((await E(`__G.S.money`))===m0+300&&(await E(`!!__G.S.achv.secret`)),'reading the sign pays $300 once');
  await E(`__G.X.readSecret()`);
  ok((await E(`__G.S.money`))===m0+300,'and not a second time');
  /* zoom steps */
  await E(`document.getElementById('talk').classList.add('hidden');__G.S.mode='play';1`);
  const zs=[];
  for(let i=0;i<6;i++){await key('Equal',187);zs.push(await E(`parseInt(document.getElementById('zTxt').textContent.replace(/\\D/g,''))`))}
  for(let i=0;i<14;i++){await key('Minus',189);zs.push(await E(`parseInt(document.getElementById('zTxt').textContent.replace(/\\D/g,''))`))}
  ok(zs.every(z=>z%5===0),'the zoom is always a multiple of 5% ('+zs.slice(0,8).join(',')+'…)');
  ok(new Set(zs).size>5&&Math.min(...zs)>=70&&Math.max(...zs)<=150,'the zoom changes between 70% and 150% ('+Math.min(...zs)+'..'+Math.max(...zs)+')');
  if(fails)process.exitCode=1;
});
