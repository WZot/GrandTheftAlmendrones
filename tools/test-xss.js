#!/usr/bin/env node
/* Markup injection test: puts HTML in the character name and in text fields of a loaded save, opens the screens that show
   text, and checks that no injected element exists and no injected script ran. */
const run=require('./headless');
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const bad='<img id=xss src=x onerror="window.__xss=1">';
  const r=await page.eval(`(()=>{const G=__G;const s=JSON.parse(JSON.stringify(G.snapshot()));
    s.ch.name=${JSON.stringify(bad)};
    const walk=(o,d)=>{if(!o||typeof o!=='object'||d>6)return;for(const k of Object.keys(o)){if(typeof o[k]==='string'&&!/^(g|k|kind|id|lang)$/.test(k)&&o[k].length>1&&k!=='v')o[k]=${JSON.stringify(bad)};else walk(o[k],d+1)}};
    const t=JSON.parse(JSON.stringify(s));walk(t,0);t.ch.name=${JSON.stringify(bad)};
    let threw='';try{G.loadGame(G.prepareSave(t))}catch(e){threw=String(e)}
    return threw})()`);
  await page.eval(`(()=>{const X=__G.X;for(const f of [()=>X.pauseStats(),()=>X.openMap(),()=>X.openRivals()]){try{f()}catch(e){}}})()`);
  await page.sleep(500);
  const found=await page.eval('!!document.getElementById("xss")');
  const ran=await page.eval('window.__xss===1');
  console.log((found?'FAIL ':'ok   ')+'no injected element in the page');
  console.log((ran?'FAIL ':'ok   ')+'no injected script ran');
  if(found||ran)process.exitCode=1;
});
