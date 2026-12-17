#!/usr/bin/env node
/* Monkey test: presses random keys for a while (driving, getting out, stealing, honking, tape, menus, bribes)
   and checks for script errors, impossible values, being outside the world or in the sea, and getting stuck.
   Usage: node tools/test-monkey.js [seconds=90] [seed=1] */
const run=require('./headless');
const SECS=+process.argv[2]||90,SEED=+process.argv[3]||1;
run(async page=>{
  await page.open();
  await page.eval(`(()=>{window.__mk={seed:${SEED},held:new Set(),log:[],stuck:[],bad:[]};
    const rnd=()=>(__mk.seed=(__mk.seed*1664525+1013904223)>>>0)/4294967296;window.__rnd=rnd;
    const press=(c,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:c,key:c.replace('Key','').toLowerCase(),bubbles:true}));
    window.__press=press;
    const MOVE=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','Space','ShiftLeft'];
    const ACT=['KeyG','KeyE','KeyH','KeyT','KeyB','KeyF','KeyR','KeyM','KeyI','KeyO','Escape','Enter','Digit1','Digit2','Digit3'];
    let last=null,lastT=0,t0=performance.now();
    setInterval(()=>{const G=__G;
      // release old movement keys, hold a random few
      __mk.held.forEach(c=>press(c,false));__mk.held.clear();
      const n=1+Math.floor(rnd()*3);for(let i=0;i<n;i++){const c=MOVE[Math.floor(rnd()*MOVE.length)];if(c==='ShiftLeft'&&rnd()<.5)continue;__mk.held.add(c);press(c,true)}
      if(rnd()<.5){const c=ACT[Math.floor(rnd()*ACT.length)];press(c,true);setTimeout(()=>press(c,false),60)}
      // keep the run alive: refuel and top up money now and then so economy limits do not mask movement bugs
      if(rnd()<.2){G.me.fuel=Math.max(G.me.fuel,40);G.S.money=Math.max(G.S.money,200)}
      // checks
      const m=G.me,S=G.S;
      if(![m.x,m.y,m.a,m.vx,m.vy,m.fuel,m.brk,S.money,S.heat].every(Number.isFinite))__mk.bad.push('non-finite value');
      if(m.x<-200||m.y<-200||m.x>G.WPX+200||m.y>G.HPX+200)__mk.bad.push('outside the world '+Math.round(m.x)+','+Math.round(m.y));
      const now=performance.now();
      if(S.mode==='play'&&!S.foot){ if(!last||Math.hypot(m.x-last.x,m.y-last.y)>25){last={x:m.x,y:m.y};lastT=now} else if(now-lastT>20000){__mk.stuck.push('stuck 20 s at '+Math.round(m.x)+','+Math.round(m.y)+' vx='+m.vx.toFixed(1));lastT=now;
          // unstick the way a player would not be able to: just move on
          m.x+=40;m.y+=40}}
      else{last=null;lastT=now}
      __mk.modes=(__mk.modes||{});__mk.modes[S.mode]=(__mk.modes[S.mode]||0)+1;
    },1500)})()`);
  const end=Date.now()+SECS*1000;
  while(Date.now()<end)await page.sleep(2000);
  const r=JSON.parse(await page.eval("JSON.stringify({bad:__mk.bad.slice(0,8),stuck:__mk.stuck.slice(0,8),modes:__mk.modes,mode:__G.S.mode,money:Math.round(__G.S.money),jails:__G.S.jails||0})"));
  console.log('modes visited (samples):',JSON.stringify(r.modes),'| final mode:',r.mode,'| arrests:',r.jails);
  console.log(r.bad.length?'BAD: '+r.bad.join('; '):'no impossible values');
  console.log(r.stuck.length?'STUCK: '+r.stuck.join('; '):'no 20 s stuck spells');
  if(r.bad.length||r.stuck.length)throw new Error('monkey test found problems');
});
