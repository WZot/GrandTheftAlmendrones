#!/usr/bin/env node
/* i18n extraction report (read-only).
   Lists the user-visible English strings in gta.html and checks them against the existing English -> Spanish pairs
   (I18N_PAIRS). It does not change the game.

   Usage: node tools/i18n-extract.js [path/to/gta.html] > docs/i18n-report.md
*/
const fs=require('fs'),vm=require('vm'),path=require('path');
const file=process.argv[2]||path.join(__dirname,'..','gta.html');
const src=fs.readFileSync(file,'utf8');
const sa=src.indexOf('<script>')+8,sb=src.lastIndexOf('</script>');
const js=src.slice(sa,sb),html=src.slice(0,sa);

/* ---- 1. existing pairs: run only the I18N_PAIRS statements in a sandbox ---- */
const pairLines=js.split('\n').filter(l=>/^(const I18N_PAIRS=|I18N_PAIRS\.push\()/.test(l));
const sb2={};vm.createContext(sb2);
try{vm.runInContext('var I18N_PAIRS;'+pairLines.join('\n').replace(/^const I18N_PAIRS=/,'I18N_PAIRS=')+';this.out=I18N_PAIRS;',sb2)}catch(e){console.error('Could not read I18N_PAIRS:',e.message)}
const PAIRS=(sb2.out||[]);const have=new Set(PAIRS.map(p=>p[0]));
const fullText=PAIRS.map(p=>p[0]);

/* ---- 2. string literals in the script (skipping the pair tables themselves) ---- */
const codeLines=js.split('\n');
const lits=[];
codeLines.forEach((line,i)=>{
  if(/^(const I18N_PAIRS=|I18N_PAIRS\.push\(|const I18N_FULL=|const GSW=|\s*\[(GW\(|\/))/.test(line))return;   /* translation tables */
  const re=/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;let m;
  while((m=re.exec(line))){
    const raw=m[1]!==undefined?m[1]:m[2]!==undefined?m[2]:m[3];
    const before=line.slice(Math.max(0,m.index-1),m.index),after=line.slice(m.index+m[0].length,m.index+m[0].length+1);
    lits.push({line:i+1+js.slice(0,0).length+html.split('\n').length-1,raw,frag:/[+]/.test(before)||/[+]/.test(after)||/^\s*\+/.test(line.slice(m.index+m[0].length))});
  }
});

/* ---- 3. keep strings that look like text a player reads ---- */
const looksText=s=>{
  const t=s.replace(/\\n/g,' ').replace(/\\'/g,"'").replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/g,' ').trim();
  if(t.length<3)return false;
  if(!/[A-Za-zÀ-ÿ]{3}/.test(t))return false;
  if(/^[#.\[]?[a-z0-9_-]+$/.test(t)&&!/\s/.test(t))return false;                 /* ids, css names, keys */
  if(/^(rgba?|hsl|#[0-9a-f]{3,8}|[0-9.]+(px|%|s|ms))/i.test(t))return false;
  if(/^(bold|italic|\d+px|monospace|source-over|lighter|multiply|pixelated|center|left|right|top|bottom|none|block|flex|hidden|play|paused|title|pull|jail|dance|talk|rivals|garage|bigmap|char|won|sink)\b/.test(t)&&!/\s.*\s/.test(t))return false;
  if(/[{};=]|=>|function|\bconst\b|\bvar\b|\bthis\./.test(t))return false;       /* code */
  if(/^(use strict|SCRIPT|STYLE|INPUT|CONTROL|Escape|Space|Enter|Minus|Equal|Numpad[A-Za-z]+)$/.test(t))return false;
  if(/^[#.][\w .#-]+$|monospace|sans-serif|^bold \d|^\d+px/.test(t))return false;                    /* css, selectors, fonts */
  if(/^<table|<\/?(th|td|tr)>/.test(t)&&t.length>100)return false;                 /* big html templates are listed separately */
  if(/^[A-Za-z]+Code$|^Key[A-Z]|^Arrow|^Digit/.test(t))return false;              /* key codes */
  return /\s/.test(t)||/^[A-ZÁÉÍÓÚÑ¡¿]/.test(t)||/[áéíóúñ¡¿!?.]/.test(t);
};
const unesc=s=>s.replace(/\\'/g,"'").replace(/\\"/g,'"').replace(/\\n/g,'\n').replace(/\\u([0-9a-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)));
const cand=lits.filter(l=>looksText(l.raw)).map(l=>({...l,text:unesc(l.raw)}));
const uniq=new Map();cand.forEach(c=>{const k=c.text;if(!uniq.has(k))uniq.set(k,{text:k,lines:[],frag:false});const u=uniq.get(k);u.lines.push(c.line);u.frag=u.frag||c.frag})
const all=[...uniq.values()];

/* ---- 4. covered by a pair? exact, or the string is made of known pieces ---- */
const norm=s=>s.replace(/\s+/g,' ').trim();
const known=new Set([...have].map(norm));
const covered=t=>known.has(norm(t))||known.has(norm(t.replace(/<[^>]+>/g,'')));
const hasSpanish=t=>/[áéíóúñ¿¡]|\b(el|la|los|las|de|del|que|para|tu|con|por)\b/i.test(t)&&!/\b(the|you|your|and|to|is)\b/i.test(t);
const ENG_WORDS=/\b(the|you|your|and|to|is|are|a|an|of|in|on|for|with|it|this|that|not|no|has|have|will|can|get|buy|sell|new|more|less|all|now|out|back|off)\b/i;
const isName=t=>!ENG_WORDS.test(t)&&/^[A-ZÁÉÍÓÚÑ0-9¡¿]/.test(t)&&t.split(/\s+/).length<=4&&!/[.!?:]$/.test(t);
const names=all.filter(a=>isName(a.text)&&!covered(a.text));
const nameSet=new Set(names.map(a=>a.text));
const spanishAlready=all.filter(a=>!nameSet.has(a.text)&&hasSpanish(a.text)&&!covered(a.text));
const rest=all.filter(a=>!nameSet.has(a.text)&&!hasSpanish(a.text));
const withPair=rest.filter(a=>covered(a.text)),noPair=rest.filter(a=>!covered(a.text));
const frags=noPair.filter(a=>a.frag),whole=noPair.filter(a=>!a.frag);

/* ---- 5. static HTML text ---- */
const htmlText=[];html.replace(/>([^<>{}]{3,})</g,(m,t)=>{const x=t.replace(/&[a-z]+;/g,' ').replace(/\s+/g,' ').trim();if(/[A-Za-z]{3}/.test(x))htmlText.push(x)});
const htmlUniq=[...new Set(htmlText)];
const htmlNo=htmlUniq.filter(t=>!covered(t));

/* ---- 6. other i18n things worth knowing ---- */
const count=re=>(js.match(re)||[]).length;
const stats={
  pairs:PAIRS.length,pairsDup:PAIRS.length-new Set(PAIRS.map(p=>p[0])).size,
  gswRules:codeLines.filter(l=>/^\s*\[(GW\(|\/)/.test(l)).reduce((n,l)=>n+(l.match(/\[(GW\(|\/)/g)||[]).length,0),
  toast:count(/\btoast\(/g),showTalk:count(/\bshowTalk\(/g),fillText:count(/fillText\(/g),innerHTML:count(/innerHTML/g),
  bulletin:count(/\bbulletin\(/g),ftxt:count(/\bftxt\(/g),speak:count(/\bspeak\(/g),
  concat:count(/'\s*\+\s*[A-Za-z_(]/g)
};

const out=[];const P=s=>out.push(s);
P('# i18n extraction report');P('');
P('Generated by `tools/i18n-extract.js`. Read-only analysis of `gta.html`. The numbers are estimates from pattern matching, not a parse of the code.');P('');
P('## Summary');P('');
P('| What | Count |');P('| --- | ---: |');
P('| English to Spanish pairs in `I18N_PAIRS` | '+stats.pairs+' |');
P('| Duplicate pair keys | '+stats.pairsDup+' |');
P('| Gender-swap regex rules (`GSW`) | '+stats.gswRules+' |');
P('| Distinct text-like string literals in the script | '+all.length+' |');
P('| ...names and place names (no translation needed) | '+names.length+' |');
P('| ...already Spanish in the source (dialogue, news, labels) | '+spanishAlready.length+' |');
P('| ...English with an exact pair | '+withPair.length+' |');
P('| ...English with **no** exact pair, whole sentences | '+whole.length+' |');
P('| ...English with **no** exact pair, pieces of a joined string | '+frags.length+' |');
P('| Static HTML text snippets | '+htmlUniq.length+' ('+htmlNo.length+' with no exact pair) |');
P('');
P('Call sites that show text: `toast(` '+stats.toast+', `showTalk(` '+stats.showTalk+', `bulletin(` '+stats.bulletin+', `ftxt(` '+stats.ftxt+', `speak(` '+stats.speak+', `fillText(` '+stats.fillText+', `innerHTML` '+stats.innerHTML+'. About '+stats.concat+' places join a quoted string to a value with `+`.');
P('');
P('**How to read it.** The runtime also translates by *substring* (the longest known pair wins), so a string marked "no exact pair" may still be partly translated. That is the fragile part this report is meant to expose.');
P('');
const section=(title,arr,limit)=>{P('## '+title+' ('+arr.length+')');P('');if(!arr.length){P('_none_');P('');return}
  arr.slice(0,limit||arr.length).forEach(a=>P('- `'+a.text.replace(/\n/g,'\\n').replace(/`/g,"'").slice(0,150)+'`  (line '+a.lines[0]+(a.lines.length>1?', +'+(a.lines.length-1):'')+')'));
  if(limit&&arr.length>limit)P('- ... and '+(arr.length-limit)+' more');P('')};
section('English strings with no exact Spanish pair (whole)',whole);
section('English fragments of joined strings (need whole-sentence templates)',frags);
section('Static HTML text with no exact pair',htmlNo.map(t=>({text:t,lines:['html']})));
section('Names and place names (for information)',names,40);
section('Strings already in Spanish in the source (not through the pair table)',spanishAlready,80);
const mismatched=PAIRS.filter(p=>!all.some(a=>norm(a.text)===norm(p[0]))&&!htmlUniq.some(t=>norm(t)===norm(p[0])));
section('Pairs whose English key no longer appears as a literal (possibly stale)',mismatched.map(p=>({text:p[0],lines:['pairs']})),150);
console.log(out.join('\n'));
