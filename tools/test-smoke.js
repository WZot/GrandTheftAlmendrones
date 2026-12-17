#!/usr/bin/env node
/* Smoke test: opens every dialog, menu and mission and fails on any page or script error.
   With no arguments it runs English and Spanish, as a man and as a woman. In Spanish it also lists
   texts the string table does not know that still look English.
   Usage: node tools/test-smoke.js            (all four)
          node tools/test-smoke.js es f       (one combination) */
const [,, lang, gender]=process.argv;
if(!lang){
  const {spawnSync}=require('child_process');let bad=0;
  for(const [l,g] of [['en','m'],['en','f'],['es','m'],['es','f']])bad+=spawnSync(process.execPath,[__filename,l,g],{stdio:'inherit'}).status?1:0;
  console.log(bad?bad+' combination(s) failed':'all passed');process.exit(bad?1:0)}
const run=require('./headless');
const ENGLISH=/\b(the|you|your|and|with|to|is|are|have|not|of|it|she|he|her|his|him|they|was|from|will|can|just|but|only|then|get|take|give|buy|find|back|now|cash|price|reward|leave|continue|accept|listen|wearing|equip|owned|time|left|fares?|rent|sleep|mark|your)\b/i;   /* clearly English words */
run(async page=>{
  await page.open({lang,gender});
  await page.eval("window.__AUDIT=new Set()");
  const call=async c=>{try{await page.eval("(()=>{try{"+c+"}catch(e){window.__err=(window.__err||[]).concat(String(e).slice(0,160))}})()")}catch(e){}await page.sleep(100)};
  const clickAll=async()=>{const n=await page.eval("document.querySelectorAll('#tkBtns button').length");for(let k=0;k<n;k++)await call("__G.S.money=9000;const b=document.querySelectorAll('#tkBtns button');if(b["+k+"])b["+k+"].click()")};
  const reset=()=>call("__G.S.mode='play';__G.S.mission=null;['talk','garage','pull','rivals','map','pause'].forEach(i=>{const e=document.getElementById(i);if(e)e.classList.add('hidden')});const t=document.getElementById('tk');t&&t.classList.add('hidden')");
  await call("__G.S.money=900;__G.S.rep=60");
  for(let i=0,n=await page.eval("__G.X.NPCS.length");i<n;i++){await call("__G.X.npcTalk(__G.X.NPCS["+i+"])");await clickAll();await reset()}
  for(let i=0;i<5;i++){await call("__G.X.propMenu(__G.X.PROPS["+i+"])");await clickAll();await reset()}
  for(let i=0,n=await page.eval("__G.X.MAMAS.length");i<n;i++){
    for(const f of ['dateMenu','danceMenu','drama']){await call("__G.X."+f+"(__G.X.MAMAS["+i+"],()=>{})");await clickAll();await reset()}
    await call("__G.X.startRomMission(__G.X.MAMAS["+i+"]);__G.X.missionLines()");await reset()}
  for(const id of Object.keys(JSON.parse(await page.eval("JSON.stringify(__G.X.MD)"))))await call("__G.S.mission=null;__G.X.startMission('"+id+"');__G.X.missionLines();__G.X.failMission('x')");
  for(const f of ['openGarage()','openRivals()','openMap()',"openPull('x')",'pauseStats()','mapPOIs()'])await call("__G.X."+f);
  const err=JSON.parse(await page.eval("JSON.stringify(window.__err||[])"));
  console.log(lang+'/'+gender+': '+(err.length?err.length+' script error(s): '+err.slice(0,3).join(' | '):'no script errors'));
  if(lang==='es'&&gender==='m'){
    const miss=JSON.parse(await page.eval("JSON.stringify([...window.__AUDIT])")).filter(s=>ENGLISH.test(s)).map(s=>s.replace(/[0-9]+/g,'#'));
    const u=[...new Set(miss)];console.log('es: '+u.length+' text(s) that look untranslated'+(u.length?':\n  '+u.slice(0,40).join('\n  '):''))}
  if(err.length)throw new Error('script errors');
});
