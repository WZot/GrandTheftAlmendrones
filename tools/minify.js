#!/usr/bin/env node
/* Makes the release file: dist/gta.min.html, the same single-file game with smaller code.
   Needs the dev packages (npm install). Steps: build the page from src/, remove the test hook (window.__G) between
   the DEBUG-START and DEBUG-END comment markers, minify the script with terser (compress and mangle), trim CSS comments
   and blank space, keep the licence header. Source files and gta.html are not touched.
   Usage: node tools/minify.js              -> dist/gta.min.html
          node tools/minify.js --keep-debug -> dist/gta.min.debug.html (keeps window.__G, so the tests can run on it:
                                               GAME_FILE=dist/gta.min.debug.html node tools/test-smoke.js) */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.join(__dirname,'..'),keepDebug=process.argv.includes('--keep-debug');
let terser;try{terser=require('terser')}catch(e){console.error('terser is not installed. Run: npm install');process.exit(2)}
execFileSync(process.execPath,[path.join(__dirname,'build.js')],{stdio:'inherit'});     // make sure gta.html is current
const html=fs.readFileSync(path.join(root,'gta.html'),'utf8');
const a=html.indexOf('<script>'),b=html.lastIndexOf('</script>');
if(a<0||b<0)throw new Error('no <script> block found in gta.html');
let code=html.slice(a+8,b);
if(!keepDebug)code=code.replace(/\/\*DEBUG-START\*\/[\s\S]*?\/\*DEBUG-END\*\//,'');
(async()=>{
  const r=await terser.minify(code,{ecma:2022,compress:{passes:2,drop_debugger:true,pure_getters:false},mangle:{toplevel:false},format:{comments:false,ascii_only:false}});
  if(r.error)throw r.error;
  let head=html.slice(0,a),tail=html.slice(b+9);
  // CSS: drop comments and collapse white space inside <style> blocks
  head=head.replace(/<style>([\s\S]*?)<\/style>/g,(m,css)=>'<style>'+css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s*([{};,>])\s*/g,'$1').replace(/\s+/g,' ').trim()+'</style>');
  const out=head+'<script>'+r.code+'</script>'+tail;
  fs.mkdirSync(path.join(root,'dist'),{recursive:true});
  const name=keepDebug?'gta.min.debug.html':'gta.min.html',file=path.join(root,'dist',name);
  fs.writeFileSync(file,out);
  const kb=n=>(n/1024).toFixed(1)+' KB',gz=n=>kb(require('zlib').gzipSync(Buffer.from(n)).length);
  console.log('script: '+kb(code.length)+' -> '+kb(r.code.length)+'   whole file: '+kb(html.length)+' ('+gz(html)+' gzip) -> '+kb(out.length)+' ('+gz(out)+' gzip)');
  console.log('wrote '+path.relative(root,file)+(keepDebug?' (with the test hook; do not publish this one)':''));
})().catch(e=>{console.error('minify failed:',e.message||e);process.exit(1)});
