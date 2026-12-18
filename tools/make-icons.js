#!/usr/bin/env node
/* Makes the favicon (icon-32.png) and the Apple touch icon (icon-180.png) from the square master src/images/icon.jpg.
   tools/build.js embeds both in gta.html. Needs Chrome (see tools/headless.js). Usage: node tools/make-icons.js */
const run=require('./headless'),fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..','src','images');
run(async page=>{
  await page.goto('file://'+path.join(dir,'icon.jpg'));
  const r=await page.eval(`(async()=>{
    const im=new Image();im.src=location.href;await im.decode();
    const ic=n=>{const k=document.createElement('canvas');k.width=k.height=n;const t=k.getContext('2d');t.imageSmoothingQuality='high';
      t.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,0,0,n,n);return k.toDataURL('image/png').split(',')[1]};
    return ic(180)+'|'+ic(32)})()`);
  const [a,b]=r.split('|');
  fs.writeFileSync(path.join(dir,'icon-180.png'),Buffer.from(a,'base64'));
  fs.writeFileSync(path.join(dir,'icon-32.png'),Buffer.from(b,'base64'));
  console.log('wrote icon-180.png ('+Math.round(a.length*0.75/1024)+' KB) and icon-32.png');
});
