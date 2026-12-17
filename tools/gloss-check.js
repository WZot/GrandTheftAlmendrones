#!/usr/bin/env node
/* Lists quoted Spanish lines in the game source that have no English gloss (see src/js/05a-gloss.js). Exit code 1 if any.
   A line counts as Spanish if it has ¿ ¡ or an accented letter, or common Spanish words. Needs acorn (npm install). */
const acorn=require('acorn'),fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..','src','js');
const gl=fs.readFileSync(path.join(dir,'05a-gloss.js'),'utf8');
const keys=new Set(Object.keys(new Function(gl+';return GLOSS')()));
const SKIP=/^(0[1356]-|05a)/;   // translation tables, i18n mechanism, this file
const SP=/[¿¡áéíóúñ]|\b(el|la|los|las|mi|tu|que|qué|eres|estás|yo|nada|muy|pero|con|para|una|un|no)\b/i;
const EN=/\b(the|you|your|she|he|and|with|is|are|of|to|it)\b/i;
let miss=0;
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&!SKIP.test(f))){
  const s=fs.readFileSync(path.join(dir,f),'utf8'),ast=acorn.parse(s,{ecmaVersion:2022,locations:true});
  (function v(n){
    if(!n||typeof n.type!=='string')return;
    if((n.type==='Literal'&&typeof n.value==='string')||n.type==='TemplateElement'){
      const val=n.type==='Literal'?n.value:n.value.cooked;
      for(const m of val.matchAll(/"([^"]{8,}?)"|«([^»]+)»/g)){
        const q=m[1]||m[2];
        if(keys.has(q)||!SP.test(q)||(EN.test(q)&&!/[¿¡áéíóúñ]/.test(q)))continue;
        if(/^[A-Za-zÁÉÍÓÚáéíóúñ0-9 ]{1,22}$/.test(q))continue;   // short names and labels
        console.log(f+':'+n.loc.start.line+'  '+q.slice(0,100));miss++;
      }
    }
    for(const k in n){const c=n[k];if(Array.isArray(c))c.forEach(v);else if(c&&typeof c.type==='string')v(c)}
  })(ast);
}
console.log(miss?miss+' quoted Spanish line(s) without a gloss':'every quoted Spanish line has a gloss');
process.exit(miss?1:0);
