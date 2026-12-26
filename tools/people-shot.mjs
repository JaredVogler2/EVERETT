#!/usr/bin/env node
// Capture the rehearsal room (people.html) in Chromium with software GL.
//   node tools/people-shot.mjs out.png '{"cam":{"from":[0,1.5,2],"to":[0,1.4,0]},"figs":[{"id":4}]}' [--w 960 --h 600]
// Several at once, in one page: node tools/people-shot.mjs --list shots.json   [{ "out": "a.png", "s": {...}, "w": 960, "h": 600 }]
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import {readFileSync, writeFileSync} from 'node:fs';
const require=createRequire('/opt/node22/lib/node_modules/');
let chromium; try { ({chromium}=require('playwright')); } catch { ({chromium}=createRequire(import.meta.url)('playwright')); }
const args=process.argv.slice(2), flag=(k,d)=>{const i=args.indexOf('--'+k);return i<0?d:args[i+1];};
const w=Number(flag('w',960)), h=Number(flag('h',600));
const shots=flag('list')?JSON.parse(readFileSync(flag('list'),'utf8')):[{out:args[0],s:JSON.parse(args[1])}];
const server=await createServer({logLevel:'silent',server:{port:0,host:'127.0.0.1',hmr:false}});
await server.listen();
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let bad=0; const seen=new Set();
const page=await browser.newPage({viewport:{width:w,height:h}});
const gripe=(where,text)=>{bad++;const t=text.replace(/\s+/g,' ').slice(0,600);if(!seen.has(t)){seen.add(t);console.error(where,t);}};
page.on('pageerror',e=>gripe('PAGE ERROR',e.message+' '+(e.stack??'')));
page.on('console',m=>{if(m.type()==='error')gripe('CONSOLE',m.text());else if(m.text().startsWith('·'))console.log(m.text());});
await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/people.html');
await page.waitForFunction(()=>window.ready,null,{timeout:90000});
for(const s of shots){
  await page.setViewportSize({width:s.w??w,height:s.h??h});
  try{
    const r=await page.evaluate(x=>window.show(x),s.s);
    if(r&&r.sheet){writeFileSync(s.out,Buffer.from(r.sheet.split(',')[1],'base64'));}else await page.screenshot({path:s.out});
    console.log(s.out,r&&r.log?r.log:'');
  }catch(e){bad++;console.error('FAILED',s.out,String(e.message).slice(0,900));}
}
await browser.close(); await server.close(); process.exit(bad?1:0);
