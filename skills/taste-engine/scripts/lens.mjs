#!/usr/bin/env node
/** Compare actual screenshots offline without loading or executing either page.
 * node scripts/lens.mjs before-phone.png after-phone.png [desktop.png ...] --out study.png */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ensure,launchChromium} from './ensure-browser.mjs';

export async function study(browser, files, output) {
  if (!files.length || files.length>6) throw new Error('Give 1–6 viewport PNGs in comparison order');
  const images=files.map(file=>{
    const buf=fs.readFileSync(file);
    if (buf.length>24*1024*1024 || buf.toString('hex',0,8)!=='89504e470d0a1a0a' ||
        buf.readUInt32BE(16)*buf.readUInt32BE(20)>2e7) throw new Error('Expected a viewport PNG under 24 MiB / 20 MP: '+file);
    return 'data:image/png;base64,'+buf.toString('base64');
  });
  const page=await browser.newPage();
  try {
    const bytes=await page.evaluate(async sources=>{
      const imgs=await Promise.all(sources.map(async src=>{
        const img=new Image();img.src=src;await img.decode();return img;
      }));
      const c=document.createElement('canvas'), g=c.getContext('2d');
      const boxes=imgs.map(im=>{
        const scale=Math.min(512/im.width,342/im.height,1);
        return [Math.round(im.width*scale),Math.round(im.height*scale)];
      });
      const h=Math.max(...boxes.map(b=>b[1]));
      c.width=boxes.reduce((x,[w])=>x+w+16,16);
      c.height=2*h+86;
      g.fillStyle='#242527';g.fillRect(0,0,c.width,c.height);
      g.fillStyle='white';g.font='14px monospace';
      let x=16;
      imgs.forEach((im,i)=>{
        const [w,height]=boxes[i];
        g.fillText(String.fromCharCode(65+i)+'  '+im.width+' x '+im.height,x,23);
        g.drawImage(im,x,36,w,height);
        g.save();g.beginPath();g.rect(x,h+66,w,height);g.clip();
        g.filter='grayscale(1) blur(2.6px)';
        g.drawImage(im,x,h+66,w,height);g.restore();x+=w+16;
      });
      return c.toDataURL().split(',')[1];
    },images);
    fs.mkdirSync(path.dirname(output),{recursive:true});
    fs.writeFileSync(output,Buffer.from(bytes,'base64'));
  } finally { await page.close(); }
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const args=process.argv.slice(2), i=args.indexOf('--out');
  const out=i<0?'taste-qa/study.png':args.splice(i,2)[1];
  if (!out || !args.length || args.some(f=>!f.endsWith('.png')) || args.some(f=>path.resolve(f)===path.resolve(out))) {
    console.error('Usage: node scripts/lens.mjs before.png after.png [--out study.png]');process.exit(2);
  }
  const browser=await launchChromium(await ensure({quiet:true}));
  try {
    await study(browser,args,out);
    console.log(out+'\n'+args.map((f,i)=>String.fromCharCode(65+i)+' '+f).join('\n'));
    console.log('Look at the lower row first. Where does the eye land? What rival wins? Check the action, order and real copy above. Keep a change only if it helps the task.');
  } finally { await browser.close(); }
}
