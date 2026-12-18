#!/usr/bin/env node
/* Shrinks the logo in src/images/almendrones.png (the 1600 px original) to src/images/almendrones.webp (cropped to the artwork,
   1000 px wide, transparent, about 100 KB), which tools/build.js embeds in gta.html. Needs Chrome (see tools/headless.js).
   Usage: node tools/make-logo.js */
const run=require('./headless'),fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..','src','images');
run(async page=>{
  await page.goto('file://'+path.join(dir,'almendrones.png'));
  const b64s=await page.eval(`(async()=>{
    const im=new Image();im.src=location.href;await im.decode();
    const W=im.naturalWidth,H=im.naturalHeight,c=document.createElement('canvas');c.width=W;c.height=H;
    const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,W,H).data;
    let x0=W,x1=0,y0=H,y1=0;
    for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(d[(y*W+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    const m=6;x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(W,x1+m);y1=Math.min(H,y1+m);
    const w=1000,h=Math.round(w*(y1-y0)/(x1-x0)),o=document.createElement('canvas');o.width=w;o.height=h;
    const q=o.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,x0,y0,x1-x0,y1-y0,0,0,w,h);
    return o.toDataURL('image/webp',0.86).split(',')[1]})()`);
  const b64=b64s;
  fs.writeFileSync(path.join(dir,'almendrones.webp'),Buffer.from(b64,'base64'));
  console.log('wrote src/images/almendrones.webp ('+Math.round(Buffer.from(b64,'base64').length/1024)+' KB)');
});
