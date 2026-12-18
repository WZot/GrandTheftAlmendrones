/* A test driver with no browser: the game runs in jsdom (a DOM written in JavaScript) with a fake clock and a canvas that draws nothing.
   It has the same page object as tools/headless.js (open, eval, sleep, send for keys and the mouse wheel, errors, goto), so a test works with both.
   page.sleep(ms) does not wait: it steps the fake clock in 60 Hz frames, so a 5 s sleep takes a fraction of a second.
   What it cannot do: layout (sizes of elements, fitting to the window), real drawing and sound. Tests that need those only run in Chrome.
   Used by run-tests.js and headless.js when GTA_ENGINE=node. */
const fs=require('fs'),path=require('path');
const {JSDOM,VirtualConsole}=require('jsdom');
const GAME=path.resolve(process.env.GAME_FILE||path.join(__dirname,'..','gta.html'));
const noop=()=>{};
/* a 2D context class whose drawing methods do nothing; the few methods that return something return something usable.
   The game replaces fillText and strokeText on its prototype (06-i18n-page.js), so it has to be a real class on window. */
class Ctx2D{
  constructor(canvas){this.canvas=canvas}
  measureText(t){return {width:String(t).length*6,actualBoundingBoxAscent:8,actualBoundingBoxDescent:2}}
  createLinearGradient(){return {addColorStop:noop}}
  createRadialGradient(){return {addColorStop:noop}}
  createConicGradient(){return {addColorStop:noop}}
  createPattern(){return {}}
  getImageData(x,y,w,h){return {data:new Uint8ClampedArray(Math.max(1,w*h*4)),width:w,height:h}}
  createImageData(w,h){return {data:new Uint8ClampedArray(Math.max(1,w*h*4)),width:w,height:h}}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  isPointInPath(){return false}
}
for(const m of ['save','restore','scale','rotate','translate','transform','setTransform','resetTransform','beginPath','closePath','moveTo','lineTo','bezierCurveTo','quadraticCurveTo',
  'arc','arcTo','ellipse','rect','roundRect','fill','stroke','clip','fillRect','strokeRect','clearRect','fillText','strokeText','drawImage','putImageData','setLineDash'])Ctx2D.prototype[m]=noop;
module.exports=async function run(test){
  let errors=[],dom,vt,timers,rafs,seq;
  const sleepSteps=ms=>{   /* advance the fake clock in frames of 1000/60 ms: timers first, then the animation frame callbacks */
    const end=vt+ms,step=1000/60;
    while(vt<end){
      vt=Math.min(end,vt+step);
      for(let guard=0;guard<1000;guard++){   /* timers due now, in order; a timer may add another */
        const due=timers.filter(t=>t.at<=vt).sort((a,b)=>a.at-b.at||a.id-b.id)[0];if(!due)break;
        if(due.every)due.at+=Math.max(1,due.every);else timers.splice(timers.indexOf(due),1);
        try{due.fn()}catch(e){errors.push(String(e&&e.stack||e))}
      }
      const cbs=rafs.splice(0);for(const f of cbs){try{f(vt)}catch(e){errors.push(String(e&&e.stack||e))}}
    }
  };
  const load=({lang='en',gender='m',keep=null}={})=>{
    if(dom)dom.window.close();
    errors=[];vt=1000;timers=[];rafs=[];seq=0;
    const vc=new VirtualConsole();vc.on('jsdomError',e=>/Not implemented/.test(e.message)||errors.push(String(e.detail&&e.detail.stack||e.message)));
    dom=new JSDOM(fs.readFileSync(GAME,'utf8'),{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:false,virtualConsole:vc,
      beforeParse(w){
        const mem=keep||{};   /* keep: localStorage items to put back after a reload (goto) */
        for(const k in mem)w.localStorage.setItem(k,mem[k]);
        if(lang&&!keep){w.localStorage.setItem('gta_lang',lang);}
        w.CanvasRenderingContext2D=Ctx2D;
        w.HTMLCanvasElement.prototype.getContext=function(){return this.__ctx||(this.__ctx=new Ctx2D(this))};
        w.HTMLCanvasElement.prototype.toDataURL=()=>'data:image/png;base64,';
        w.performance.now=()=>vt;
        w.requestAnimationFrame=f=>{rafs.push(f);return ++seq};w.cancelAnimationFrame=noop;
        w.setTimeout=(fn,ms=0,...a)=>{const id=++seq;timers.push({id,fn:()=>fn(...a),at:vt+Math.max(0,+ms||0)});return id};
        w.setInterval=(fn,ms=0,...a)=>{const id=++seq;timers.push({id,fn:()=>fn(...a),at:vt+Math.max(1,+ms||1),every:Math.max(1,+ms||1)});return id};
        w.clearTimeout=w.clearInterval=id=>{const i=timers.findIndex(t=>t.id===id);if(i>=0)timers.splice(i,1)};
        w.matchMedia=()=>({matches:false,addEventListener:noop,removeEventListener:noop,addListener:noop,removeListener:noop});
        w.addEventListener('error',e=>errors.push(String(e.error&&e.error.stack||e.message)));
        w.addEventListener('unhandledrejection',e=>errors.push('unhandled rejection: '+e.reason));
      }});
    sleepSteps(100);
  };
  const keyOf={W:87,A:65,S:83,D:68,w:87,a:65,s:83,d:68};
  const page={errors:null,
    sleep:async ms=>sleepSteps(ms),
    async send(method,p={}){
      const w=dom.window,d=w.document;
      if(method==='Input.dispatchKeyEvent'){
        const type=p.type==='keyDown'||p.type==='rawKeyDown'?'keydown':'keyup';
        d.body.dispatchEvent(new w.KeyboardEvent(type,{key:p.key,code:p.code,keyCode:p.windowsVirtualKeyCode,which:p.windowsVirtualKeyCode,bubbles:true,cancelable:true,shiftKey:!!(p.modifiers&8)}));
      }else if(method==='Input.dispatchMouseEvent'&&p.type==='mouseWheel'){
        const el=(d.elementFromPoint&&d.elementFromPoint(p.x,p.y))||d.body;
        el.dispatchEvent(new w.WheelEvent('wheel',{deltaX:p.deltaX||0,deltaY:p.deltaY||0,clientX:p.x,clientY:p.y,bubbles:true,cancelable:true}));
      }else if(method==='Emulation.setDeviceMetricsOverride'){
        w.innerWidth=p.width;w.innerHeight=p.height;w.dispatchEvent(new w.Event('resize'));
      }else throw new Error('nodepage: not supported: '+method);
      sleepSteps(20);return {result:{}};
    },
    async eval(e){let r=dom.window.eval(e);if(r&&typeof r.then==='function'){r=r.then?await new Promise((res,rej)=>{let done=false;r.then(v=>{done=true;res(v)},rej);
        const iv=setInterval(()=>{if(!done)sleepSteps(50)},1);r.then(()=>clearInterval(iv),()=>clearInterval(iv))}):r}
      if(r===undefined)return undefined;if(r!==null&&typeof r==='object')return JSON.parse(JSON.stringify(r));return r},
    async shot(){},
    async goto(){if(!dom){load({lang:null});sleepSteps(1200);return}const keep={};const ls=dom.window.localStorage;for(let i=0;i<ls.length;i++)keep[ls.key(i)]=ls.getItem(ls.key(i));load({lang:null,keep});sleepSteps(1200)},
    async open({lang='en',gender='m'}={}){
      load({lang,gender});sleepSteps(1200);
      const d=dom.window.document;d.getElementById('startBtn').click();sleepSteps(300);
      d.querySelector('[data-g='+gender+']').click();d.getElementById('chOk').click();sleepSteps(900)}};
  Object.defineProperty(page,'errors',{get:()=>errors});
  let code=0;
  try{await test(page)}catch(e){console.log('TEST ERROR:',e.message+(process.env.GTA_STACK?' '+e.stack:''));code=1}
  if(errors.length){console.log('PAGE ERRORS:\n'+errors.slice(0,8).join('\n'));code=1}
  try{dom&&dom.window.close()}catch(e){}
  process.exit(code);
};
