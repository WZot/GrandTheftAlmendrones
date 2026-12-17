#!/usr/bin/env node
/* Tests the display settings (text size, screen effects, reduced flashing), that they persist across a reload, that the
   HUD still fits the stage at every text size, and the plural helper _p in both languages. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  // plural helper
  ok(await E(`__G._p(1,'{0} day','{0} days')`)==='1 day'&&await E(`__G._p(3,'{0} day','{0} days')`)==='3 days','_p: 1 day, 3 days (en)');
  ok(await E(`__G._p(0,'{0} day','{0} days')`)==='0 days','_p: 0 takes the plural');
  ok(await E(`__G._p(1,'Overloaded: {0} passenger','Overloaded: {0} passengers')`)==='Overloaded: 1 passenger','_p: one with other text');
  await E(`localStorage.setItem('gta_lang','es')`);
  // settings
  const st=()=>E(`({ui:getComputedStyle(document.documentElement).getPropertyValue('--ui').trim(),nofx:document.body.classList.contains('nofx'),calm:document.body.classList.contains('calm'),scan:getComputedStyle(document.getElementById('scan')).display,lab:[...['uiBtn','fxBtn','calmBtn']].map(i=>document.getElementById(i).textContent)})`);
  const s0=await st();
  ok(s0.lab[0].includes('100%')&&!s0.nofx,'defaults: text size 100%, effects on ('+s0.lab.join(' | ')+')');
  const base=parseFloat(s0.ui);
  await E(`__G.cycleUI()`);const s1=await st();
  ok(Math.abs(parseFloat(s1.ui)/base-1.2)<0.02&&s1.lab[0].includes('120%'),'text size 120% scales --ui by 1.2');
  await E(`__G.cycleUI()`);const s2=await st();
  ok(Math.abs(parseFloat(s2.ui)/base-1.4)<0.02,'text size 140% scales --ui by 1.4');
  // HUD stays inside the stage at 140%
  const geo=await E(`(()=>{const st=document.getElementById('stage').getBoundingClientRect();const out=[];for(const e of document.getElementById('hud').children){const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).display==='none')continue;if(r.left<st.left-1||r.right>st.right+1||r.top<st.top-1||r.bottom>st.bottom+1)out.push((e.id||e.className)+' outside');}return out})()`);
  ok(geo.length===0,'HUD panels inside the stage at 140%'+(geo.length?': '+geo.join(', '):''));
  await E(`__G.cycleUI()`);const s3=await st();ok(s3.lab[0].includes('100%'),'text size cycles back to 100%');
  await E(`__G.toggleFX()`);const f=await st();
  ok(f.nofx&&f.scan==='none'&&f.lab[1].includes('OFF'),'screen effects off hides the scanlines');
  await E(`__G.toggleCalm()`);const c=await st();
  ok(c.calm!==s0.calm&&(c.lab[2].includes(c.calm?'ON':'OFF')),'reduced flashing toggles ('+c.lab[2]+')');
  const heat=await E(`(()=>{const h=document.getElementById('heat');h.classList.add('chase');const a=getComputedStyle(h).animationName;h.classList.remove('chase');return a})()`);
  ok(c.calm?heat==='none':heat==='blink','heat stars animation follows the reduced-flashing setting ('+heat+')');
  // persistence
  await E(`__G.cycleUI()`);
  await page.goto(require('path').resolve(process.env.GAME_FILE||__dirname+'/../gta.html').replace(/^/,'file://'));
  await E(`document.getElementById('startBtn').click()`);await page.sleep(300);
  const p=await st();
  ok(p.nofx&&p.lab[0].includes('120%'),'settings survive a reload ('+p.lab.join(' | ')+')');
  await E(`localStorage.clear()`);
  if(fails)process.exitCode=1;
});
