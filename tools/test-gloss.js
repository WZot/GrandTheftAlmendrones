#!/usr/bin/env node
/* English glosses for Spanish speech: added in English mode (dates, talks, toasts), not in Spanish mode, and every quoted
   Spanish line in the source has one (tools/gloss-check.js). */
const run=require('./headless'),{execFileSync}=require('child_process'),path=require('path');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
if(!process.argv[2])try{execFileSync(process.execPath,[path.join(__dirname,'gloss-check.js')],{stdio:'pipe'});ok(true,'every quoted Spanish line has a gloss')}catch(e){ok(false,'gloss-check: '+String(e.stdout).split('\n').slice(0,4).join(' | '))}
const lang=process.argv[2];
if(!lang){   /* parent: run the checks once per language in separate processes (the driver exits when done) */
  let code=0;for(const l of ['en','es']){try{process.stdout.write(execFileSync(process.execPath,[__filename,l]).toString())}catch(e){process.stdout.write(String(e.stdout));code=1}}
  process.exit(fails||code);
}
else{
    run(async page=>{
      await page.open({lang,gender:'m'});
      const E=e=>page.eval(e);
      const a=await E(`__G.gloss('"Me gustas, y no sé disimular."')`);
      const b=await E(`__G.gloss('<i>"¿Qué haces con MI jevita, asere?"</i> and "Hay un control en Capitolio. No pases por ahí sin permiso." end')`);
      const c=await E(`__G.gloss('¡Dale, campeón, que tú puedes!',true)`);
      if(lang==='en'){
        ok(/I like you, and I can't hide it/.test(a)&&a.startsWith('"Me gustas'),'en: a line gets its translation after the closing quote');
        ok(/MY girl/.test(b)&&/There's a checkpoint at Capitolio/.test(b),'en: lines in HTML and lines with a place name are glossed');
        ok(c==='¡Dale, campeón, que tú puedes! (Go on, champ, you can do it!)','en: plain text gets the translation in brackets');
        const date=await E(`(()=>{const G=__G,S=G.S,m=G.MAMAS[0];S.mode='play';S.aff={};S.aff[m.id]=60;S.money=500;G.me.pax.length=0;m.tier=1;G.X.dateMenu(m);[...document.querySelectorAll('#tkBtns button')][0].click();return [...document.querySelectorAll('#tkBtns button')].map(b=>b.textContent)})()`);
        ok(date.length===3&&date.every(t=>/\(.+\)$/.test(t)),'en: the three date answers each show a translation');
      }else{
        ok(a==='"Me gustas, y no sé disimular."'&&c==='¡Dale, campeón, que tú puedes!','es: nothing is added in Spanish mode');
      }
    });
}
