#!/usr/bin/env node
/* The real first-run path: title screen -> Start -> character dialog is visible -> "Start hustling" -> the car drives.
   (page.open() skips this path, which once hid a broken page.html: an unclosed div put the dialog inside a hidden one.) */
const run=require('./headless'),fs=require('fs'),path=require('path');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const html=fs.readFileSync(path.join(__dirname,'..','src','page.html'),'utf8').split('<script')[0];
ok((html.match(/<div\b/g)||[]).length===(html.match(/<\/div>/g)||[]).length,'src/page.html has balanced <div> tags');
run(async page=>{
  await page.goto('file://'+(process.env.GAME_FILE||path.join(__dirname,'..','gta.html')));await page.sleep(1200);
  await page.eval(`localStorage.clear()`);
  await page.eval(`document.getElementById('startBtn').click()`);await page.sleep(500);
  const w=await page.eval(`document.getElementById('charc').getBoundingClientRect().width`);
  ok(w>300,'the character dialog is visible after Start ('+Math.round(w)+' px wide)');
  await page.eval(`document.getElementById('chOk').click()`);await page.sleep(600);
  const y0=await page.eval(`__G.me.y`);
  await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'w',code:'KeyW',windowsVirtualKeyCode:87});await page.sleep(1200);
  ok((await page.eval(`__G.S.mode`))==='play','the game is in play mode');
  ok((await page.eval(`__G.me.y`))>y0+20,'the car drives when W is held');
  if(fails)process.exitCode=1;
});
