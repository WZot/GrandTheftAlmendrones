#!/usr/bin/env node
/* Builds gta.html from the sources in src/: page.html (markup and CSS) and src/js/*.js (game code, in file-name order).
   The result is one self-contained file that opens by double-click, so there is no module loader and no server needed.
   Usage: node tools/build.js          write gta.html
          node tools/build.js --check  fail if gta.html is not what the sources build (use in CI or before committing) */
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),src=path.join(root,'src');
const page=fs.readFileSync(path.join(src,'page.html'),'utf8');
const files=fs.readdirSync(path.join(src,'js')).filter(f=>f.endsWith('.js')).sort();
const code=files.map(f=>fs.readFileSync(path.join(src,'js',f),'utf8')).join('');
const out=page.replace('/*__SCRIPT__*/\n',()=>"(()=>{\n'use strict';\n"+code+'})();\n');
if(process.argv.includes('--check')){
  const cur=fs.readFileSync(path.join(root,'gta.html'),'utf8');
  if(cur!==out){console.error('gta.html is out of date. Edit the files in src/ and run: node tools/build.js');process.exit(1)}
  console.log('gta.html matches src/ ('+files.length+' files)');
}else{fs.writeFileSync(path.join(root,'gta.html'),out);console.log('built gta.html from '+files.length+' files, '+out.split('\n').length+' lines')}
