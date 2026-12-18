#!/usr/bin/env node
/* The army's Mi-8: it comes when the army is called out (heat 4 or a hot limousine), hovers over the player, keeps the cops on the
   trail while it sees the player, cannot see under cover (garage, yard of an owned home), and goes home when its fuel is out.
   Usage: node tools/test-heli.js */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e),HOT=()=>E(`(()=>{const S=__G.S;S.heat=4.5;S.mode='play';__G.cars.forEach(c=>{if(c.kind==='cop'&&!c.keep){c.vx=c.vy=0;c.state='patrol'}})})()`),J=async e=>JSON.parse(await E(`JSON.stringify(${e})`));
  await E(`(()=>{const G=__G,S=G.S;S.mode='play';S.foot=null;G.cars.length=0;S.newsTimer=1e9;S.spawnT=1e9;S.heli=null;S.heliCd=0;S.heat=0;G.me.x=G.X.GARAGE_Z.x+120;G.me.y=G.X.GARAGE_Z.y+120;G.me.vx=G.me.vy=0;G.S.clock=((12-S.startHour+24)%24)*15})()`);
  await page.sleep(2000);
  ok(!(await E(`!!__G.S.heli`)),'no helicopter without the army');
  await E(`__G.S.heat=4.5`);
  let h=false;for(let k=0;k<10&&!h;k++){await HOT();await page.sleep(500);h=await E(`!!__G.S.heli`)}
  ok(h,'at heat 4 a Mi-8 arrives');
  const d0=await E(`Math.round(Math.hypot(__G.S.heli.x-__G.me.x,__G.S.heli.y-__G.me.y))`);
  ok(d0>500,'it comes from far away ('+d0+' px)');
  let near=false;for(let k=0;k<30&&!near;k++){await HOT();await page.sleep(500);near=await E(`Math.hypot(__G.S.heli.x-__G.me.x,__G.S.heli.y-__G.me.y)<200`)}
  ok(near,'it flies up to the player');
  await HOT();await page.sleep(1500);await HOT();await page.sleep(1500);
  ok(await E(`__G.S.heliSees`),'in the open it sees the player');
  const heat=await E(`__G.S.heat`);await E(`(()=>{__G.S.heat=4.5})()`);
  /* a cop far away that has lost the player keeps the trail while the helicopter sees */
  await E(`(()=>{const G=__G,c=G.X.newCar('cop');c.x=G.me.x+300;c.y=G.me.y;c.state='chase';c.lost=5;c.plain=false;G.cars.push(c);window.CP=c})()`);
  await page.sleep(1500);
  ok((await E(`CP.state`))==='chase'&&(await E(`CP.lost`))<5,'the cops do not lose the trail while it sees');
  /* under cover */
  await E(`(()=>{const G=__G;G.me.x=G.X.GARAGE_Z.x;G.me.y=G.X.GARAGE_Z.y;G.me.vx=G.me.vy=0})()`);
  await HOT();await page.sleep(1500);
  ok(!(await E(`__G.S.heliSees`)),"in Chicho's garage it cannot see the player");
  /* a yard of an owned home */
  await E(`(()=>{const G=__G,p=G.PROPS.find(p=>p.id==='villa');G.S.props.villa=1;G.setPropBays();const y=G.propYard(p);G.me.x=y.x;G.me.y=y.y;G.me.vx=G.me.vy=0;G.S.heli.x=y.x+80;G.S.heli.y=y.y})()`);
  await HOT();await page.sleep(1500);
  ok(!(await E(`__G.S.heliSees`)),'in the yard of an owned villa it cannot see the player either');
  await E(`(()=>{const G=__G;G.me.x=G.X.GARAGE_Z.x+120;G.me.y=G.X.GARAGE_Z.y+120;G.S.heli.x=G.me.x+60;G.S.heli.y=G.me.y})()`);
  await HOT();await page.sleep(1500);
  ok(await E(`__G.S.heliSees`),'back in the open it sees again');
  /* fuel */
  await E(`__G.S.heli.life=0`);
  await page.sleep(800);
  ok(await E(`__G.S.heli.leaving&&__G.S.heliCd>100`),'out of fuel it goes home and will not come back for two minutes');
  ok(!(await E(`__G.S.heliSees`)),'and it stops seeing');
  process.exit(fails?1:0);
});
