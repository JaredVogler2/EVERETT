#!/usr/bin/env node
// Capture the bench (or any local page) in Chromium with software GL.
//   node tools/shot.mjs out.png "piece=ferry&t=1088&from=20,8,20&to=0,2,0" [--w 1200 --h 750 --jobs 2]
// Several shots at once: node tools/shot.mjs --list shots.json   [{ "out": "...", "q": "..." }]
// Many looks at one thing, which is a good deal quicker: --looks looks.json   { "q": "piece=…", "looks": [{ "out": "...", "from": [x,y,z], "to": [x,y,z], "fov": 45, "t": 1088 }] }
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import {readFileSync} from 'node:fs';
const require=createRequire('/opt/node22/lib/node_modules/');
let chromium; try { ({chromium}=require('playwright')); } catch { ({chromium}=createRequire(import.meta.url)('playwright')); }
const args=process.argv.slice(2), flag=(k,d)=>{const i=args.indexOf('--'+k);return i<0?d:args[i+1];};
const w=Number(flag('w',1200)), h=Number(flag('h',750)), dpr=Number(flag('dpr',1));
const looks=flag('looks')?JSON.parse(readFileSync(flag('looks'),'utf8')):null, shots=looks?[{q:looks.q,looks:looks.looks}]:flag('list')?JSON.parse(readFileSync(flag('list'),'utf8')):[{out:args[0],q:args[1]}];
const server=await createServer({logLevel:'silent',server:{port:0,host:'127.0.0.1',hmr:false}});
await server.listen();
const base='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let bad=0; const seen=new Set(); const gripe=(where,text)=>{bad++; const t=text.replace(/\s+/g,' '); const i=t.indexOf('ERROR:'); const key=i<0?t.slice(0,300):t.slice(i,i+420); if(!seen.has(key)){seen.add(key);console.error(where,key);}};
const run=async s=>{
  const page=await browser.newPage({viewport:{width:s.w??w,height:s.h??h},deviceScaleFactor:s.dpr??dpr});
  page.on('pageerror',e=>gripe('PAGE ERROR',e.message));
  page.on('console',m=>{if(m.type()==='error')gripe('CONSOLE',m.text()); else if(/^light /.test(m.text()))console.log(m.text());});
  page.setDefaultTimeout(240000); await page.goto(base+'/bench.html?'+s.q,{timeout:240000});
  await page.waitForFunction(()=>window.ready,null,{timeout:240000}).catch(()=>{bad++;console.error('TIMEOUT',s.out);});
  if (s.looks) for (const l of s.looks) { await page.evaluate(l=>window.again(l.from,l.to,l.fov,l.t),l); await page.screenshot({path:l.out,timeout:240000}); console.log(l.out); } else { await page.screenshot({path:s.out,timeout:240000}); console.log(s.out); } await page.close();
};
// A few pages at a time. Software GL already uses every core.
const queue=[...shots]; await Promise.all(Array.from({length:Number(flag('jobs',2))}).map(async()=>{while(queue.length)await run(queue.shift());}));
await browser.close(); await server.close(); process.exit(bad?1:0);
