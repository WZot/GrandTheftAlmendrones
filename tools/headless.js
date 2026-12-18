/* Minimal headless-Chrome driver for the tests in this folder (no dependencies, Node 22+ for WebSocket).
   Usage in a test:  const run=require('./headless'); run(async page=>{ await page.open(); ... });
   Set CHROME to the browser binary if it is not in the usual place. */
const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const CANDIDATES=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean);
const CHROME=CANDIDATES.find(p=>fs.existsSync(p));
const GAME='file://'+path.resolve(process.env.GAME_FILE||path.join(__dirname,'..','gta.html'));   /* GAME_FILE: test another build, e.g. the minified one */
const get=u=>new Promise((res,rej)=>http.get(u,r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>res(b))}).on('error',rej));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
module.exports=process.env.GTA_ENGINE==='node'?require('./nodepage'):async function run(test){   /* GTA_ENGINE=node: no browser, see nodepage.js */
  if(!CHROME){console.error('No Chrome found. Set the CHROME environment variable.');process.exit(2)}
  const port=9333+Math.floor(Math.random()*500),dir=fs.mkdtempSync(path.join(os.tmpdir(),'gta-prof-'));
  const proc=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,'--user-data-dir='+dir,'--window-size=1100,720','--allow-file-access-from-files','about:blank'],{stdio:'ignore',detached:true});   /* own process group, so that the whole browser (renderers, gpu, helpers) can be killed together */
  /* Always kill the browser and delete its profile when this process ends, however it ends: normal end, process.exit() inside a test, an error before the page is up, Ctrl-C or the runner's timeout (SIGTERM). */
  const cleanup=()=>{try{process.kill(-proc.pid,'SIGKILL')}catch(e){try{proc.kill('SIGKILL')}catch(e2){}}try{fs.rmSync(dir,{recursive:true,force:true})}catch(e){}};
  process.on('exit',cleanup);for(const sg of ['SIGINT','SIGTERM','SIGHUP'])process.on(sg,()=>process.exit(130));
  process.on('uncaughtException',e=>{console.log('CRASH:',e.stack||e);process.exit(1)});process.on('unhandledRejection',e=>{console.log('CRASH:',e&&e.stack||e);process.exit(1)});
  let list;for(let i=0;i<60;i++){try{list=JSON.parse(await get(`http://127.0.0.1:${port}/json`));break}catch(e){await sleep(200)}}
  if(!list){console.log('TEST ERROR: Chrome did not start (no DevTools port '+port+')');process.exit(1)}
  const ws=new WebSocket(list.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
  let id=0;const pend={},errors=[];
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id]}
    else if(d.method==='Runtime.exceptionThrown')errors.push((d.params.exceptionDetails.exception||{}).description||d.params.exceptionDetails.text)};
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}))});
  await send('Runtime.enable');await send('Page.enable');
  const page={errors,sleep,send,   /* send: raw DevTools protocol call */
    async shot(file){const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(file,Buffer.from(r.result.data,'base64'))},   /* save a screenshot (png) */
    async goto(u){await send('Page.navigate',{url:u});await sleep(1200)},
    async eval(e){const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});
      if(!r.result)throw new Error("CDP: "+JSON.stringify(r.error));if(r.result.exceptionDetails)throw new Error((r.result.exceptionDetails.exception||{}).description||r.result.exceptionDetails.text);return r.result.result.value},
    async open({lang='en',gender='m'}={}){   /* load the game, pass the title and character screens */
      await this.goto(GAME);await this.eval(`localStorage.setItem('gta_lang','${lang}');localStorage.removeItem('gta_char');localStorage.removeItem('gta_save')`);
      await this.goto(GAME);await this.eval("document.getElementById('startBtn').click()");await sleep(300);
      await this.eval(`document.querySelector('[data-g=${gender}]').click();document.getElementById('chOk').click()`);await sleep(900)}};
  let code=0;
  try{await test(page)}catch(e){console.log('TEST ERROR:',e.message);code=1}
  if(errors.length){console.log('PAGE ERRORS:\n'+errors.slice(0,8).join('\n'));code=1}
  ws.close();process.exit(code);   /* the exit handler kills Chrome */
};
