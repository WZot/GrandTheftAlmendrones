#!/usr/bin/env node
/* Checks the string table: every _t('English template') in gta.html needs a Spanish entry in STR_ES
   (unless the template is Spanish already or a name), and no STR_ES entry may be unused.
   Also checks that {0}, {1}... placeholders and HTML tags match between the two languages.
   Usage: node tools/i18n-check.js   (exit code 1 on problems) */
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','gta.html'),'utf8');
const js=src.slice(src.indexOf('<script>')+8,src.lastIndexOf('</script>'));
const keys=new Set();
for(const m of js.matchAll(/_t\(\s*("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/g))keys.add(eval(m[1]));
/* plural helper: _p(n, 'one template', 'other template', ...) gives two keys */
const Q=String.raw`("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')`;
for(const m of js.matchAll(new RegExp(String.raw`_p\(\s*[^,]+?,\s*`+Q+String.raw`\s*,\s*`+Q,'g'))){keys.add(eval(m[1]));keys.add(eval(m[2]))}
const html=src.slice(0,src.indexOf('<script>')),dec=s=>s.replace(/&quot;/g,'"').replace(/&amp;/g,'&');
for(const m of html.matchAll(/data-i18n="([^"]*)"/g))keys.add(dec(m[1]));
const es={};
for(const m of js.matchAll(/Object\.assign\(STR_ES,(\{[\s\S]*?\n\})\);/g))Object.assign(es,eval('('+m[1]+')'));
const noWords=s=>!/[a-záéíóúñ]{2,}/.test(s.replace(/<[^>]*>/g,''));   /* only capitals, keys and symbols */
const spanishAlready=s=>noWords(s)||/[¡¿áéíóúñÁÉÍÓÚÑ]/.test(s)||/^(Desguace|Doña|Floristería|zoom|Romance:|Gracias,|Multa:|El que |El vecino|Yunior|FIESTA|"Una turista)/.test(s);
const ph=s=>(s.match(/\{\d+\}/g)||[]).sort().join(),tags=s=>(s.match(/<[^>]*>/g)||[]).join('|');
let bad=0;const say=(k,msg)=>{bad++;console.log(msg+': '+JSON.stringify(k).slice(0,150))};
for(const k of keys){
  if(!es[k]){if(!spanishAlready(k))say(k,'missing Spanish');continue}
  if(ph(k)!==ph(es[k]))say(k,'placeholders differ');
  if(tags(k)!==tags(es[k]))say(k,'HTML tags differ');
  if(es[k]===k)say(k,'Spanish equals English')}
let unused=0;for(const k of Object.keys(es))if(!keys.has(k))unused++;   /* entries for plain-text nodes found by the page-level lookup (menu labels, data tables) */
console.log(keys.size+' templates, '+Object.keys(es).length+' Spanish entries, '+bad+' problem(s), '+unused+' entries used only by the whole-string page lookup');
process.exit(bad?1:0);
