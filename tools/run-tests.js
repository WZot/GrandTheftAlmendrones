#!/usr/bin/env node
/* Runs the tests in parallel, most of them without a browser: tools/nodepage.js runs the game in jsdom with a fake clock (a whole run takes
   about half a minute). Tests that need real layout or sound (CHROME_ONLY below) run in headless Chrome, side by side with the others.
   Usage: node tools/run-tests.js [--quick] [--chrome | --node] [-j N] [--verbose] [name ...]
     --quick   the short set (QUICK below), for a check while working. The full set is for before a commit.
     --chrome  run every test in headless Chrome, as the real thing (several minutes). Worth doing before a release.
     --node    skip the tests that need Chrome.
     -j N      tests at once (default: half the cores, 2 to 6)
     name      only these tests, for example "save zoo" runs test-save.js and test-zoo.js
   Tests in SERIAL measure speed or traffic over real time, so a busy machine makes them fail for no reason: they run alone, after the rest.
   A test that is slow because it repeats the same steps for several settings (smoke) is split into SHARDS that run side by side.
   The time of every test is saved in tools/.test-times.json (not committed); the next run starts the slowest ones first, which shortens the total.
   A test fails when it exits with a code other than 0, or prints a line starting with FAIL, or a page error. Output of passing tests is hidden
   (use --verbose to see it). Exit code 1 if anything failed. */
const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
const args=process.argv.slice(2),flag=f=>args.includes(f);
const jIdx=args.indexOf('-j'),ALLCHROME=flag('--chrome'),jobs=jIdx>=0?Math.max(1,+args[jIdx+1]||1):ALLCHROME?Math.min(6,Math.max(2,Math.floor(os.cpus().length/2))):Math.min(8,Math.max(2,os.cpus().length-1));
const names=args.filter((a,i)=>!a.startsWith('-')&&!(jIdx>=0&&i===jIdx+1));
const CHROME_ONLY=['fit','scroll','sirens','newgame','hudcover'];   /* need layout (sizes, the mouse wheel) or the Web Audio API, which jsdom does not have */
const SERIAL=['zebra','models','sirens','carjack','reach','pump','monkey','scroll','newgame'];
const ALONE=['water'];   /* these depend on timing even without Chrome (jsdom): they fail now and then when many jobs share the machine, so they run alone after the others */
const QUICK=['save','north','xss','settings','newgame','zoo','traits','softlock'];
const SHARDS={smoke:[['en','m'],['en','f'],['es','m'],['es','f']]};   /* test-smoke.js takes the language and the character gender as arguments */
const dir=__dirname,root=path.join(dir,'..');
const all=fs.readdirSync(dir).filter(f=>/^test-.+\.js$/.test(f)&&f!=='test-release.js').map(f=>f.slice(5,-3)).sort();
let pick=names.length?all.filter(n=>names.includes(n)):flag('--quick')?all.filter(n=>QUICK.includes(n)):all.filter(n=>n!=='monkey');   /* monkey is a long random run: ask for it by name */
const unknown=names.filter(n=>!all.includes(n));if(unknown.length){console.error('unknown test: '+unknown.join(', '));process.exit(2)}
const t0=Date.now(),results=[],timesFile=path.join(dir,'.test-times.json');
let times={};try{times=JSON.parse(fs.readFileSync(timesFile,'utf8'))}catch(e){}
const chrome=n=>ALLCHROME||CHROME_ONLY.includes(n);
const jobsOf=n=>(SHARDS[n]||[[]]).map(a=>({n,a,chrome:chrome(n),key:n+(a.length?' '+a.join('/'):'')}));
const runOne=(job,tag,retry=1)=>new Promise(res=>{
  const n=job.key,t=Date.now(),p=spawn(process.execPath,[path.join(dir,'test-'+job.n+'.js'),...job.a],{cwd:root,env:Object.assign({},process.env,job.chrome?{GTA_ENGINE:'chrome'}:{GTA_ENGINE:'node'})});let out='';
  p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);
  const timer=setTimeout(()=>{out+='\nFAIL timed out after 240 s\n';p.kill()},240000);
  p.on('close',async code=>{clearTimeout(timer);
    if(code!==0&&retry&&/webSocketDebuggerUrl|No Chrome found/.test(out)){await runOne(job,tag,0);return res()}   /* Chrome did not start (many starting at once): try once more */
    const bad=code!==0||/^(FAIL|PAGE ERRORS|TEST ERROR)/m.test(out),s=((Date.now()-t)/1000).toFixed(0);
    results.push({n,bad,out,s});times[n]=+s;console.log((bad?'FAIL ':'ok   ')+n.padEnd(14)+s.padStart(4)+' s'+(tag?'  ('+tag+')':job.chrome?'  (Chrome)':''));res()});
});
(async()=>{
  const byTime=(a,b)=>(times[b.key]??20)-(times[a.key]??20);   /* slowest first */
  if(flag('--node'))pick=pick.filter(n=>!CHROME_ONLY.includes(n));
  const J=pick.flatMap(jobsOf),isSer=j=>(j.chrome&&SERIAL.includes(j.n))||ALONE.includes(j.n);   /* Chrome jobs depend on real time; so do the ones in ALONE */
  const par=J.filter(j=>!isSer(j)).sort(byTime),ser=J.filter(isSer).sort(byTime);
  console.log('running '+(par.length+ser.length)+' jobs, '+Math.min(jobs,par.length||1)+' at a time'+(ser.length?', then '+ser.length+' alone':''));
  const queue=par.slice();
  await Promise.all(Array.from({length:Math.min(jobs,queue.length)},async()=>{while(queue.length)await runOne(queue.shift())}));
  for(const j of ser)await runOne(j,'alone');
  try{fs.writeFileSync(timesFile,JSON.stringify(times,null,1))}catch(e){}
  const bad=results.filter(r=>r.bad);
  for(const r of bad){console.log('\n===== '+r.n+' =====');console.log(flag('--verbose')?r.out:r.out.split('\n').filter(l=>/^(FAIL|PAGE ERRORS|TEST ERROR)|^\s+at |Error/.test(l)).slice(0,12).join('\n'))}
  if(flag('--verbose'))for(const r of results.filter(r=>!r.bad))console.log('\n===== '+r.n+' =====\n'+r.out);
  console.log('\n'+(results.length-bad.length)+' of '+results.length+' jobs passed in '+((Date.now()-t0)/1000).toFixed(0)+' s'+(bad.length?'; failed: '+bad.map(r=>r.n).join(', '):''));
  process.exit(bad.length?1:0);
})();
