#!/usr/bin/env node
// Grows the far trees (src/render/land/kinds.ts) and takes their pictures from
// the side, four times as large as they are kept, for woods.py to put on a sheet.
//   node tools/matter/woods.mjs <raw folder>
//   python3 -I tools/matter/woods.py <raw folder> public/matter/woods.webp
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {KINDS} from '../../src/render/land/kinds.ts';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright'), out=process.argv[2]; if(!out)throw Error('Where to?'); mkdirSync(out,{recursive:true});
const server=await createServer({logLevel:'silent',server:{port:0,host:'127.0.0.1',hmr:false}}); await server.listen();
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}), page=await browser.newPage({viewport:{width:320,height:200}});
page.on('pageerror',e=>{console.error(e.message);process.exitCode=1;}); page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,900));}); page.setDefaultTimeout(240000);
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/bench.html?woods&piece=gull&quiet&nowater&nobounce`); await page.waitForFunction(()=>window.ready);
for(let i=0;i<KINDS.length;i++){const p=await page.evaluate(n=>window.portrait(n),i); for(const k of ['body','open'])writeFileSync(join(out,`${i}.${k}.rgba`),Buffer.from(p[k],'base64')); console.log(i,KINDS[i].name);}
await browser.close(); await server.close();
