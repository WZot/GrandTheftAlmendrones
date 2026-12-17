#!/usr/bin/env node
/* Checks that two versions of the game script are the same program: parses both and compares the syntax trees,
   ignoring comments, whitespace, parentheses, quote style and line positions.
   Usage: node tools/ast-same.js old.html new.html   (or a .js file). Used when reformatting or adding comments. */
const fs=require('fs'),acorn=require('acorn');
function script(f){const s=fs.readFileSync(f,'utf8');if(!f.endsWith('.html'))return s;const a=s.indexOf('<script>')+8,b=s.lastIndexOf('</script>');return s.slice(a,b)}
function norm(n){if(Array.isArray(n))return n.map(norm);if(n&&typeof n==='object'){const o={};for(const k of Object.keys(n)){if(['start','end','loc','range','raw'].includes(k))continue;o[k]=norm(n[k])}return o}return n}
const A=norm(acorn.parse(script(process.argv[2]),{ecmaVersion:2022})),B=norm(acorn.parse(script(process.argv[3]),{ecmaVersion:2022}));
const sa=JSON.stringify(A),sb=JSON.stringify(B);
if(sa===sb){console.log('same program');process.exit(0)}
let i=0;while(sa[i]===sb[i])i++;console.log('DIFFERENT near: '+sa.slice(Math.max(0,i-120),i+120)+'\n   vs: '+sb.slice(Math.max(0,i-120),i+120));process.exit(1);
