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
/* Fonts are embedded (base64 woff2, latin subset) so the game looks the same offline. Lobster is 400; Quicksand is one
   variable font file that covers weights 400 to 700. Both are under the SIL Open Font License 1.1 (see NOTICE). */
const b64=f=>fs.readFileSync(path.join(src,'fonts',f)).toString('base64');
const fontCss=[['Lobster','lobster-latin.woff2','400'],['Quicksand','quicksand-latin.woff2','400 700']]
  .map(([n,f,w])=>"@font-face{font-family:'"+n+"';font-style:normal;font-weight:"+w+";font-display:swap;src:url(data:font/woff2;base64,"+b64(f)+") format('woff2')}").join('\n');
/* The logo (src/images/almendrones.webp, made by tools/make-logo.js from the big original) is embedded as a data URI in the CSS. */
const logoFile=path.join(src,'images','almendrones.webp');
const logoUri=fs.existsSync(logoFile)?'data:image/webp;base64,'+fs.readFileSync(logoFile).toString('base64'):'';
const icoUri=n=>{const f=path.join(src,'images','icon-'+n+'.png');return fs.existsSync(f)?'data:image/png;base64,'+fs.readFileSync(f).toString('base64'):''};
const out=page.replace(/__LOGO__/g,()=>logoUri).replace(/__ICON180__/g,()=>icoUri(180)).replace(/__ICON32__/g,()=>icoUri(32)).replace('/*__FONTS__*/',()=>fontCss).replace('/*__SCRIPT__*/\n',()=>"(()=>{\n'use strict';\n"+code+'})();\n');
if(process.argv.includes('--check')){
  const cur=fs.readFileSync(path.join(root,'gta.html'),'utf8');
  if(cur!==out){console.error('gta.html is out of date. Edit the files in src/ and run: node tools/build.js');process.exit(1)}
  console.log('gta.html matches src/ ('+files.length+' files)');
}else{fs.writeFileSync(path.join(root,'gta.html'),out);console.log('built gta.html from '+files.length+' files, '+out.split('\n').length+' lines')}
