#!/usr/bin/env node
/* The HUD panels never cover the player: the car or the walker is put at the corners and edges of the map (and past the shore), with
   the minimap large and hidden, at two window shapes, and its place on the screen must not fall inside any panel. Chrome only (needs layout). */
const run=require('./headless');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
run(async page=>{
  await page.open({lang:'en',gender:'m'});
  const E=e=>page.eval(e);
  const pts=[['NW',60,60],['N',1200,40],['NE',2300,60],['W',40,1000],['E',2400,1000],['SW',60,2480],['S',1200,2500],['SE',2300,2480],['sea',1200,2700]];
  for(const [w,h] of [[1100,720],[700,1000]]){
    await page.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await page.sleep(500);
    /* all places in one call inside the page: set the place, wait until the camera has stopped moving (at most 90 frames), measure */
    const res=JSON.parse(await E(`(async()=>{const G=__G,out=[],frame=()=>new Promise(r=>requestAnimationFrame(r));
      const pts=${JSON.stringify(pts)};
      for(const mm of [0,2])for(const foot of [false,true])for(const [name,x,y] of pts){
        G.S.miniMode=mm;G.setZoom(4/3);G.setMini();G.S.mode='play';G.S.foot=foot?{x,y,ph:0,mv:0,stun:0,face:1}:null;G.me.x=foot?x+200:x;G.me.y=y;G.me.vx=G.me.vy=0;G.S.cam.x=x;G.S.cam.y=y;
        let px=-1,py=-1,still=0;for(let k=0;k<90&&still<3;k++){G.me.x=foot?x+200:x;G.me.y=y;G.me.vx=G.me.vy=0;if(foot){G.S.foot.x=x;G.S.foot.y=y}await frame();still=(Math.abs(G.CX-px)<0.01&&Math.abs(G.CY-py)<0.01)?still+1:0;px=G.CX;py=G.CY}
        const a=G.S.foot||G.me,st=document.getElementById('stage').getBoundingClientRect(),
          sx=st.left+(a.x-G.CX)/G.VW*st.width,sy=st.top+(a.y-G.CY)/G.VH*st.height,hit=[];
        for(const id of ['mini','dash','watch','mpanel','zoomctl']){const e=document.getElementById(id);if(!e||e.classList.contains('hidden'))continue;const q=e.getBoundingClientRect();
          if(q.width&&sx>q.left-6&&sx<q.right+6&&sy>q.top-6&&sy<q.bottom+6)hit.push(id)}
        out.push({foot,name,mm,hit})}
      return JSON.stringify(out)})()`));
    const bad=res.filter(r=>r.hit.length).map(r=>(r.foot?'foot':'car')+' '+r.name+' mini'+r.mm+' under '+r.hit.join('+')),n=res.length;
    ok(!bad.length,w+'x'+h+': no panel covers the player at '+n+' places'+(bad.length?' ('+bad.slice(0,4).join('; ')+')':''));
  }
  if(fails)process.exitCode=1;
});
