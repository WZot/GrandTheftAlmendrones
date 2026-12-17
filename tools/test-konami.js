#!/usr/bin/env node
/* Easter egg: the Konami code turns the car into a flying DeLorean (over walls and the sea, no crashes); typing the code
   again, opening the pause menu or getting out lands it. */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const CODES=[['ArrowUp',38],['ArrowUp',38],['ArrowDown',40],['ArrowDown',40],['ArrowLeft',37],['ArrowRight',39],['ArrowLeft',37],['ArrowRight',39],['KeyB',66],['KeyA',65]];
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const type=async(codes)=>{for(const [c,vk] of codes){const key=c.startsWith('Key')?c.slice(3).toLowerCase():c;
    await page.send('Input.dispatchKeyEvent',{type:'keyDown',key,code:c,windowsVirtualKeyCode:vk});
    await page.send('Input.dispatchKeyEvent',{type:'keyUp',key,code:c,windowsVirtualKeyCode:vk});}
    await page.sleep(150)};
  ok(!(await E(`!!__G.S.fly`)),'not flying at the start');
  await type(CODES.slice(0,9));
  ok(!(await E(`!!__G.S.fly`)),'nine keys of the code do nothing');
  await type(CODES.slice(9));
  ok(await E(`!!__G.S.fly`),'the full code takes off');
  /* fly straight into the sea and over buildings: no sinking, no crash, no wall */
  await E(`(()=>{const G=__G;G.me.x=816;G.me.y=1760;G.me.a=Math.PI/2;G.me.vx=0;G.me.vy=330;G.me.brk=0})()`);
  await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'w',code:'KeyW',windowsVirtualKeyCode:87});
  await page.sleep(1800);
  const r=JSON.parse(await E(`JSON.stringify({m:__G.S.mode,y:Math.round(__G.me.y),brk:__G.me.brk,fly:!!__G.S.fly,sea:__G.tileAtXY?0:0})`));
  await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'w',code:'KeyW',windowsVirtualKeyCode:87});
  ok(r.m==='play'&&r.y>1900,'flies over the shore and the sea without sinking (y '+r.y+', mode '+r.m+')');
  ok(r.brk===0,'no damage while flying');
  /* west over the buildings */
  await E(`(()=>{const G=__G;G.me.x=1500;G.me.y=700;G.me.a=Math.PI;G.me.vx=-300;G.me.vy=0})()`);
  await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'w',code:'KeyW',windowsVirtualKeyCode:87});
  await page.sleep(1500);
  const x2=await E(`__G.me.x`);
  await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'w',code:'KeyW',windowsVirtualKeyCode:87});
  ok(x2<1100,'keeps going through the town ('+Math.round(x2)+')');
  /* landing: over the sea the car is put on a road */
  await type(CODES);
  ok(!(await E(`!!__G.S.fly`)),'the code again lands');
  const safe=await E(`(()=>{const G=__G;const t=G.tileAtXY;return G.me.x>0})()`);
  /* pause lands too */
  await type(CODES);
  ok(await E(`!!__G.S.fly`),'takes off again');
  await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await page.sleep(300);
  ok(!(await E(`!!__G.S.fly`))&&(await E(`__G.S.mode`))==='paused','the pause menu lands it');
  await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await page.sleep(200);
  /* the typed arrows must not break normal play: a typed-wrong code does nothing */
  await type([['ArrowUp',38],['ArrowUp',38],['ArrowUp',38],['ArrowDown',40],['KeyB',66],['KeyA',65]]);
  ok(!(await E(`!!__G.S.fly`)),'a wrong sequence does nothing');
  ok(page.errors.length===0,'no script errors ('+JSON.stringify(page.errors).slice(0,120)+')');
  if(fails)process.exitCode=1;
});
