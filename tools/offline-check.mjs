#!/usr/bin/env node
// Pulls the plug on a built game, in a real browser, and looks whether it still opens.
//   node tools/offline-check.mjs                 everything, under a minute
//   node tools/offline-check.mjs --only update   the checks whose name holds that word
// A tiny site stands in for the game. It is built with the game's own vite.config.ts and carries the
// real worker, the real src/save/offline.ts and a list written by the real tools/precache.mjs.
// When dist/game has been built, a copy of it is tried as well. Chromium only.
import { chromium } from 'playwright';
import {createServer} from 'node:http';
import {build} from 'vite';
import {execFileSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {dirname, extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const only=process.argv.includes('--only')?process.argv[process.argv.indexOf('--only')+1]:'';
const repo=fileURLToPath(new URL('..',import.meta.url)), scratch=mkdtempSync(join(tmpdir(),'everett-offline-')), began=Date.now(); let bad=0, ran=0;
const pause=ms=>new Promise(r=>setTimeout(r,ms));

// ---- a host ----
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.txt':'text/plain; charset=utf-8'};
/** A plain static host with several tenants, which can be unplugged and plugged in again on the same port. Like many, it packs text, lets browsers keep things for ten minutes and has opinions about index.html. */
const host={
  port:0, server:null, sockets:new Set(), tenants:new Map(), hits:[],
  start(){return new Promise(done=>{this.server=createServer((req,res)=>this.answer(req,res)).on('connection',s=>{this.sockets.add(s);s.on('close',()=>this.sockets.delete(s));}).listen(this.port,'127.0.0.1',()=>{this.port=this.server.address().port;done();});});},
  stop(){return new Promise(done=>{this.server.close(()=>done()); for(const s of this.sockets)s.destroy();});},
  get base(){return 'http://127.0.0.1:'+this.port;},
  answer(req,res){
    const path=decodeURIComponent(new URL(req.url,'http://x').pathname), at=[...this.tenants.keys()].filter(p=>path.startsWith(p)).sort((a,b)=>b.length-a.length)[0];
    if(!at){res.writeHead(404).end('nothing here');return;}
    const t=this.tenants.get(at), name=path.slice(at.length), worker=/-sw\.js$/.test(req.headers.referer??''); this.hits.push({name:at+name,worker});
    if(t.harm?.(name||'index.html',req,res,worker))return;
    if(t.clean&&name==='index.html'){res.writeHead(301,{location:at}).end();return;}
    const file=join(t.dir,name||'index.html'); if(!existsSync(file)||!statSync(file).isFile()){res.writeHead(404,{'content-type':'text/html'}).end('<h1>not found</h1>');return;}
    this.send(req,res,extname(file),readFileSync(file),t.fresh);
  },
  send(req,res,ext,bytes,fresh){
    const pack=/gzip/.test(req.headers['accept-encoding']??'')&&ext in TYPES;
    res.writeHead(200,{'content-type':TYPES[ext]??'application/octet-stream','cache-control':fresh?'no-store':'max-age=600','access-control-allow-origin':'*',vary:'accept-encoding, origin',...(pack&&{'content-encoding':'gzip'})}).end(pack?gzipSync(bytes):bytes);
  },
};

// ---- a tiny game, twice ----
const put=(file,text)=>{mkdirSync(dirname(file),{recursive:true}); writeFileSync(file,text);};
const ODD='odd/café @2x+1 #3.txt';
const tiny=async version=>{
  const root=join(scratch,'site '+version), pub=join(root,'public'), out=join(scratch,'v'+version);
  cpSync(join(repo,'public'),pub,{recursive:true});
  put(join(pub,'words.json'),JSON.stringify({version})); put(join(pub,ODD),'odd '+version); put(join(pub,'.hidden'),'x'); put(join(pub,'_headers'),'x');
  put(join(root,'index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>tiny</title></head><body><p id="who"></p><script type="module" src="./main.ts"></script></body></html>');
  put(join(root,'version.ts'),`export const VERSION=${version};`); put(join(root,'look.css'),`body{color:rgb(${version},2,3)}`);
  put(join(root,'lazy.ts'),`import {VERSION} from './version.ts'; export const word='lazy '+VERSION;`); put(join(root,'count.ts'),'onmessage=e=>{let n=0;for(let i=1;i<=e.data;i++)n+=i;postMessage(n);};');
  put(join(root,'main.ts'),`
    import './look.css'; import {VERSION} from './version.ts';
    import {offlineState,onOffline,playing,startOffline,takeUpdate} from ${JSON.stringify(join(repo,'src/save/offline.ts'))};
    const seen=[offlineState()]; onOffline(s=>seen.push(s));
    Object.assign(globalThis,{site:{version:VERSION,seen,offlineState,playing,takeUpdate,startOffline,
      all:async()=>[VERSION,getComputedStyle(document.body).color,(await import('./lazy.ts')).word,
        await new Promise(r=>{const w=new Worker(new URL('./count.ts',import.meta.url),{type:'module'});w.onmessage=e=>{w.terminate();r(e.data);};w.postMessage(20);}),
        (await (await fetch('./words.json?v='+VERSION)).json()).version,await (await fetch('./odd/caf%C3%A9 @2x+1 %233.txt')).text()]}});
    document.querySelector('#who').textContent='version '+VERSION; void startOffline();`);
  await build({configFile:join(repo,'vite.config.ts'),root,publicDir:pub,logLevel:'silent',build:{outDir:out,emptyOutDir:true}});
  return out;
};
const precache=dir=>execFileSync(process.execPath,[join(repo,'tools/precache.mjs'),dir],{encoding:'utf8',stdio:'pipe'}).trim();
const listOf=dir=>JSON.parse(/\/\*LIST\*\/([\s\S]*?)\/\*END\*\//.exec(readFileSync(join(dir,'everett-sw.js'),'utf8'))[1]);
/** Resolves when the worker has asked the host for a file. */
const asked=async name=>{for(let i=0;i<160;i++){if(host.hits.some(h=>h.worker&&h.name===name))return; await pause(50);} throw Error('the worker never asked for '+name);};
const everything=v=>[v,`rgb(${v}, 2, 3)`,'lazy '+v,210,v,'odd '+v];
/** The same files, to be spoiled at will. */
const copyOf=(dir,name)=>{const to=join(scratch,name); rmSync(to,{recursive:true,force:true}); cpSync(dir,to,{recursive:true}); return to;};

// ---- a browser ----
let browser; const gripes=[];
/** Errors on a page fail the check it happened in. Not finding the network is what some of them are for. */
const watch=page=>{page.on('pageerror',e=>gripes.push('PAGE ERROR '+e.message)); return page;};
const enter=async(ctx,at,{state}={})=>{const page=watch(await ctx.newPage()); await page.goto(host.base+at); if(state)await is(page,state); return page;};
const is=(page,state,timeout=8000)=>page.waitForFunction(s=>globalThis.site?.offlineState()===s,state,{timeout});
/** For questions the page needs a moment to answer. waitForFunction takes the promise itself for a yes. */
const until=async(page,ask)=>{for(let i=0;i<160;i++){if(await page.evaluate(ask))return; await pause(50);} throw Error('it never came to that: '+ask);};
const all=page=>page.evaluate(()=>site.all());
/** What is really in the cache, read by somebody who does not trust the worker: names, and files whose hash is right. */
const shelves=page=>page.evaluate(async()=>{
  const out={}; for(const name of await caches.keys()){const c=await caches.open(name); out[name]={}; for(const r of await c.keys()){const b=await (await c.match(r)).arrayBuffer(); out[name][decodeURIComponent(new URL(r.url).pathname)]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');}} return out;
});
const expected=(at,dir)=>Object.fromEntries(listOf(dir).files.map(([p,h])=>[at+decodeURIComponent(p),h]));
const check=async(name,job)=>{
  if(only&&!name.includes(only))return; const t=Date.now(); ran++; host.tenants.clear(); host.hits.length=0; gripes.length=0;
  const ctx=await browser.newContext();
  try{const note=await job(ctx); assert.deepEqual(gripes,[]); console.log(`ok    ${name}${note?' · '+note:''} (${Date.now()-t} ms)`);}
  catch(e){bad++; console.error(`FAIL  ${name}\n${String(e?.stack??e).split('\n').slice(0,14).join('\n')}`);}
  await ctx.close(); if(!host.server.listening)await host.start();
};

const v1=await tiny(1), v2=await tiny(2), bare=copyOf(v1,'bare'); console.log('tiny site: '+precache(v1)); precache(v2);
await host.start(); browser=await chromium.launch({args:['--host-resolver-rules=MAP plain.test 127.0.0.1','--no-proxy-server']});

// ---- the list ----
await check('the list holds every real file with its hash, and nothing else',async()=>{
  const walk=(d,p='')=>readdirSync(join(d,p),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d,p+e.name+'/'):[p+e.name]), {version,files}=listOf(v1), names=files.map(([p])=>decodeURIComponent(p));
  assert.deepEqual(names.toSorted(),walk(v1).filter(f=>!['everett-sw.js','.hidden','_headers'].includes(f)).sort()); assert.ok(names.includes(ODD)&&names.includes('index.html')&&names.length>=7);
  for(const [i,[,h]] of files.entries())assert.equal(h,createHash('sha256').update(readFileSync(join(v1,names[i]))).digest('hex'));
  const again=copyOf(v1,'again'), before=readFileSync(join(again,'everett-sw.js'),'utf8'); precache(again); assert.equal(readFileSync(join(again,'everett-sw.js'),'utf8'),before,'running it twice changes nothing');
  writeFileSync(join(again,'words.json'),'{}'); precache(again); assert.notEqual(listOf(again).version,version); assert.notEqual(listOf(v2).version,version);
  for(const gone of ['index.html','everett-sw.js']){const dir=copyOf(v1,'gone'); rmSync(join(dir,gone)); assert.throws(()=>precache(dir),e=>e.status===1&&e.stderr.includes(gone));}
});

// ---- the plug ----
for(const [at,clean] of [['/',false],['/everett/',true],['/a/deep place/',false]])await check(`served from ${at}, then no network`,async ctx=>{
  host.tenants.set(at,{dir:v1,clean}); const page=await enter(ctx,at,{state:'ready'}); assert.deepEqual(await page.evaluate(()=>site.seen),['preparing','ready']);
  assert.deepEqual(await shelves(page),{[`everett ${new URL(at,host.base).pathname} files ${listOf(v1).version}`]:expected(at,v1)});
  await host.stop(); await assert.rejects(ctx.request.get(host.base+at+'words.json'),'the network really is gone');
  await page.reload(); assert.deepEqual(await all(page),everything(1)); await is(page,'ready');
  for(const more of ['?from=home#there','index.html']){const p=await enter(ctx,at+more,{state:'ready'}); assert.deepEqual(await all(p),everything(1),more); await p.close();}
  return `${listOf(v1).files.length} files`;
});

// ---- not ready until it is ----
await check('it does not say ready while a file is still on its way',async ctx=>{
  let go; const held=new Promise(r=>{go=r;}); host.tenants.set('/',{dir:v1,harm:(name,req,res)=>{if(name!=='words.json')return false; void held.then(()=>host.send(req,res,'.json',readFileSync(join(v1,name)))); return true;}});
  const page=await enter(ctx,'/'); await asked('/words.json'); await pause(400);
  assert.deepEqual(await page.evaluate(()=>site.seen),['preparing']); go(); await is(page,'ready'); assert.deepEqual(Object.values(await shelves(page)),[expected('/',v1)]);
});
await check('a file that is not what the list says is never kept, and it tries again',async ctx=>{
  let spoil=true; host.tenants.set('/',{dir:v1,harm:(name,req,res)=>{if(!spoil||name!=='words.json')return false; host.send(req,res,'.json',Buffer.from('{"version":9}')); return true;}});
  const page=await enter(ctx,'/'); await asked('/words.json'); await pause(500); assert.deepEqual(await page.evaluate(async()=>[site.seen,!!(await navigator.serviceWorker.getRegistration())?.active]),[['preparing'],false]);
  assert.ok(Object.values(await shelves(page)).every(s=>!('/words.json' in s))); assert.equal((await all(page))[0],1,'the game itself goes on'); spoil=false; await is(page,'ready');
  assert.deepEqual(Object.values(await shelves(page)),[expected('/',v1)]);
});
await check('a connection that drops half way is picked up where it was left',async ctx=>{
  // The very first file on the list is lost, and only for the worker, while everything after it is still on its way.
  const first=decodeURIComponent(listOf(v1).files[0][0]); let drop=true; host.tenants.set('/',{dir:v1,fresh:true,harm:(name,req,res,worker)=>{
    if(!drop||!worker||name==='everett-sw.js')return false; if(name===first)req.socket.destroy(); else setTimeout(()=>host.send(req,res,extname(name),readFileSync(join(v1,name)),true),120); return true;}});      // a slow line
  const page=await enter(ctx,'/'); await asked('/'+first); await until(page,async()=>!(await navigator.serviceWorker.getRegistration())); const got=Object.keys(Object.values(await shelves(page))[0]).length; assert.equal(got,listOf(v1).files.length-1,'everything else is kept for the next try');
  await ctx.setOffline(true); await ctx.setOffline(false); drop=false; await is(page,'ready');
  const names=host.hits.filter(h=>h.worker).map(h=>h.name), twice=[...new Set(names.filter((n,i)=>names.indexOf(n)!==i))].filter(n=>n!=='/'+first); assert.deepEqual(twice,[]); return `${got} of ${listOf(v1).files.length} were already there`;
});
await check('a file the browser has thrown out is noticed and mended',async ctx=>{
  host.tenants.set('/',{dir:v1,fresh:true}); const page=await enter(ctx,'/',{state:'ready'}); const lose=()=>page.evaluate(async()=>{for(const n of await caches.keys())await (await caches.open(n)).delete('/words.json');});
  await lose(); await page.reload(); await is(page,'ready'); assert.deepEqual(Object.values(await shelves(page)),[expected('/',v1)]);
  await lose(); await host.stop(); await page.reload(); await pause(600); assert.deepEqual(await page.evaluate(()=>[site.version,site.seen]),[1,['preparing']],'it opens, and does not call itself ready'); await host.start(); await is(page,'ready');
  // Changed where it lies, which a browser would not notice.
  await page.evaluate(async()=>{for(const n of await caches.keys())await (await caches.open(n)).put('/words.json',new Response('{"version":7}'));}); await page.reload(); await is(page,'ready'); assert.equal((await all(page))[4],1);
});

// ---- a new version ----
await check('a replaced worker during the offline check can be asked again',async ctx=>{
  host.tenants.set('/everett/',{dir:v1});
  await ctx.addInitScript(()=>{
    const send=ServiceWorker.prototype.postMessage;
    globalThis.checks=0;
    ServiceWorker.prototype.postMessage=function(...args){
      if(args[0]==='everett check' && ++globalThis.checks===1)throw new DOMException('The worker went away','InvalidStateError');
      return send.apply(this,args);
    };
  });
  const page=await enter(ctx,'/everett/',{state:'ready'});
  assert.ok(await page.evaluate(()=>globalThis.checks>=2),'the failed request was forgotten');
  await host.stop(); assert.deepEqual(await all(page),everything(1));
});
await check('a lost update message releases the title screen and a later attempt works',async ctx=>{
  const t={dir:v1}; host.tenants.set('/everett/',t);
  const page=await enter(ctx,'/everett/',{state:'ready'});
  t.dir=v2; await page.reload(); await is(page,'update');
  const result=await page.evaluate(async()=>{
    const send=ServiceWorker.prototype.postMessage;
    let called=0;
    ServiceWorker.prototype.postMessage=function(...args){
      if(args[0]==='everett switch'){called++;throw new DOMException('The worker went away','InvalidStateError');}
      return send.apply(this,args);
    };
    try {const ok=await site.takeUpdate();return {ok,called};}
    finally {ServiceWorker.prototype.postMessage=send;}
  });
  assert.deepEqual(result,{ok:false,called:1});
  assert.deepEqual(await all(page),everything(1));
  assert.equal(await page.evaluate(()=>site.takeUpdate()),true);
  await page.reload(); await is(page,'ready'); assert.deepEqual(await all(page),everything(2));
});
await check('an update waits while a game is played or another window is open, and then starts whole',async ctx=>{
  const at='/everett/', t={dir:v1}; host.tenants.set(at,t); const page=await enter(ctx,at,{state:'ready'}); assert.equal(await page.evaluate(()=>site.takeUpdate()),false,'there is none');
  await page.evaluate(async()=>{for(const n of ['everett / files 1','everett /everett/x/ files 1','everett','theirs'])await (await caches.open(n)).put('/x',new Response('theirs'));});
  t.dir=v2; await page.reload(); await is(page,'update'); assert.deepEqual(await all(page),everything(1),'the old one goes on, whole');
  assert.equal(await page.evaluate(async()=>{site.playing(true); return site.takeUpdate();}),false,'not in the middle of a game');
  const other=await enter(ctx,at,{state:'update'}); assert.equal(await page.evaluate(async()=>{site.playing(false); return site.takeUpdate();}),false,'not under another window'); assert.deepEqual(await all(other),everything(1)); await other.close();
  assert.equal(await page.evaluate(()=>site.takeUpdate()),true); await page.reload(); await is(page,'ready'); await host.stop(); await page.reload(); assert.deepEqual(await all(page),everything(2));
  const {[`everett ${at} files ${listOf(v2).version}`]:mine,...rest}=await shelves(page); assert.deepEqual(mine,expected(at,v2)); assert.deepEqual(Object.keys(rest).sort(),['everett','everett / files 1','everett /everett/x/ files 1','theirs']);
});
await check('an update nobody took starts by itself once every window is closed',async ctx=>{
  const t={dir:v1}; host.tenants.set('/',t); let page=await enter(ctx,'/',{state:'ready'}); t.dir=v2; await page.reload(); await is(page,'update'); await page.reload(); assert.equal((await all(page))[0],1,'coming back is not closing');
  await page.close(); await pause(300); await host.stop(); page=await enter(ctx,'/',{state:'ready'}); assert.deepEqual(await all(page),everything(2));
});
await check('an update that breaks off leaves the old one as it was',async ctx=>{
  const t={dir:v1}; host.tenants.set('/',t); const page=await enter(ctx,'/',{state:'ready'}); t.dir=v2; t.harm=(name,req)=>{if(name!=='words.json')return false; req.socket.destroy(); return true;};
  await page.reload(); await is(page,'ready'); await pause(900); assert.deepEqual(await page.evaluate(async()=>[site.offlineState(),!!(await navigator.serviceWorker.getRegistration()).waiting]),['ready',false]);
  await host.stop(); await page.reload(); assert.deepEqual(await all(page),everything(1)); await is(page,'ready'); t.harm=undefined; await host.start(); await page.reload(); await is(page,'update'); await page.evaluate(()=>site.takeUpdate()); await page.reload(); await host.stop(); await page.reload(); assert.deepEqual(await all(page),everything(2));
});

// ---- the neighbours ----
const theirs=join(scratch,'neighbour'); put(join(theirs,'index.html'),'<!doctype html><title>neighbour</title><p>neighbour'); put(join(theirs,'plain.html'),'<!doctype html><title>plain</title><p>plain');
put(join(theirs,'their-sw.js'),`oninstall=e=>e.waitUntil(caches.open('their files').then(c=>c.put('x',new Response('kept'))));onfetch=e=>{if(e.request.url.endsWith('/ask'))e.respondWith(new Response('theirs'));};`);
await check('somebody else on the same host keeps their pages, their worker and their files',async ctx=>{
  host.tenants.set('/',{dir:v1}); host.tenants.set('/other/',{dir:theirs}); const next=await enter(ctx,'/other/plain.html');
  await next.evaluate(async()=>{await navigator.serviceWorker.register('/other/their-sw.js'); while(!(await navigator.serviceWorker.getRegistration('/other/'))?.active)await new Promise(r=>setTimeout(r,20)); await (await caches.open('everett /other/ files 1')).put('/x',new Response('theirs')); await (await caches.open('everett')).put('/x',new Response('theirs'));
    await (await caches.open('their files')).put('/',new Response('<title>stale</title>',{headers:{'content-type':'text/html'}})); await (await caches.open('their files')).put('/index.html',new Response('<title>stale</title>',{headers:{'content-type':'text/html'}}));}); await next.reload();      // they keep pages too, and one of them has our address
  const plain=watch(await ctx.newPage()); host.tenants.set('/plain/',{dir:theirs}); await plain.goto(host.base+'/plain/plain.html');
  const page=await enter(ctx,'/',{state:'ready'});
  assert.equal(await plain.evaluate(()=>!!navigator.serviceWorker.controller),false,'a page of somebody else that was open is not taken hold of');
  assert.deepEqual(await next.evaluate(async()=>[new URL(navigator.serviceWorker.controller.scriptURL).pathname,await (await fetch('/other/ask')).text(),document.title]),['/other/their-sw.js','theirs','plain']);
  const names=Object.keys(await shelves(page)); assert.deepEqual(names.filter(n=>!n.startsWith('everett / files ')).sort(),['everett','everett /other/ files 1','their files']);
  assert.equal(await page.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).map(r=>new URL(r.scope).pathname).sort().join()),'/,/other/'); await next.goto(host.base+'/other/'); assert.equal(await next.title(),'neighbour');
  await host.stop(); await page.reload(); assert.deepEqual(await all(page),everything(1));
});
await check('two copies of the game on one host do not mix',async ctx=>{
  host.tenants.set('/',{dir:v1}); host.tenants.set('/everett/',{dir:v2}); const a=await enter(ctx,'/',{state:'ready'}), b=await enter(ctx,'/everett/',{state:'ready'}); await host.stop(); await a.reload(); await b.reload();
  assert.deepEqual([await all(a),await all(b)],[everything(1),everything(2)]); assert.deepEqual(await shelves(a),{[`everett / files ${listOf(v1).version}`]:expected('/',v1),[`everett /everett/ files ${listOf(v2).version}`]:expected('/everett/',v2)});
});
await check('a worker that already looks after this very directory is left alone',async ctx=>{
  const dir=copyOf(v1,'shared'); cpSync(theirs,dir,{recursive:true,filter:f=>!f.endsWith('index.html')}); host.tenants.set('/shared/',{dir}); const page=await enter(ctx,'/shared/plain.html');
  await page.evaluate(async()=>{await navigator.serviceWorker.register('their-sw.js'); await navigator.serviceWorker.ready;}); await page.goto(host.base+'/shared/'); await is(page,'unsupported'); assert.deepEqual(await all(page),everything(1));
  assert.deepEqual(await page.evaluate(async()=>[(await navigator.serviceWorker.getRegistrations()).map(r=>new URL(r.active.scriptURL).pathname),await caches.keys()]),[['/shared/their-sw.js'],['their files']]);
});

// ---- where it cannot be ----
await check('where it cannot work it says so, and the game goes on',async ctx=>{
  host.tenants.set('/',{dir:v1}); const page=watch(await ctx.newPage()); await page.goto(`http://plain.test:${host.port}/`); assert.deepEqual([await page.evaluate(()=>[isSecureContext,site.seen]),await all(page)],[[false,['unsupported']],everything(1)]);
  const frame=join(scratch,'frame'); put(join(frame,'index.html'),'<!doctype html><title>frame</title><iframe sandbox="allow-scripts" src="/"></iframe>'); host.tenants.set('/frame/',{dir:frame}); await page.goto(host.base+'/frame/');
  let inside; for(let i=0;i<40&&!inside;i++){inside=await page.frames()[1]?.evaluate(()=>globalThis.site&&[origin,site.version,site.offlineState()]).catch(()=>null); await pause(50);} assert.deepEqual(inside,['null',1,'unsupported']);
  host.tenants.set('/bare/',{dir:bare}); const none=await enter(ctx,'/bare/'); await pause(1500); assert.deepEqual(await none.evaluate(async()=>[site.seen,(await caches.keys()).filter(n=>n.includes('/bare/'))]),[['preparing'],[]],'a build nobody wrote a list for never says ready');
});

// ---- the game itself, if it has been built ----
const game=join(repo,'dist/game');
if(existsSync(join(game,'index.html')))for(const at of ['/','/everett/'])await check(`dist/game served from ${at}, then no network`,async ctx=>{
  // Let the real application install its own worker. Registering one here
  // would hide a missing startup call. The reading path also leaves the
  // model shop cold so the worker must have fetched it for a later visit.
  const dir=copyOf(game,'game'), list=listOf(dir);
  assert.ok(list.version && list.files.length);
  host.tenants.set(at,{dir});
  const page=watch(await ctx.newPage()), timeout=Number(process.env.EVERETT_TEST_TIMEOUT)||180000;
  page.setDefaultTimeout(timeout);
  const play=async()=>{
    await page.locator('#door .yes').click();
    await page.waitForFunction(()=>globalThis.everett?.frame && !everett.down);
    return page.evaluate(async()=>({key:everett.frame.view.key,digest:await everett.link.ask({k:'digest'})}));
  };
  await page.goto(host.base+at+'?read');
  const opening=await play();
  assert.equal(opening.key,'nell/look');
  const active=await page.evaluate(async timeout=>{
    const ready=navigator.serviceWorker.ready.then(reg=>{
      const channel=new MessageChannel();
      return new Promise(resolve=>{
        channel.port1.onmessage=e=>resolve([new URL(reg.scope).pathname,e.data]);
        reg.active.postMessage('everett check',[channel.port2]);
      });
    });
    return Promise.race([ready,new Promise(resolve=>setTimeout(()=>resolve('no active game worker'),timeout))]);
  },timeout);
  assert.deepEqual(active,[at,list.version]);
  const kept=await shelves(page);
  assert.deepEqual(Object.values(kept),[expected(at,dir)],'all the original bytes, including the lazy workers');
  const title=await page.title(),failed=[];
  await host.stop();
  page.on('requestfailed',r=>failed.push(r.url()));
  const answer=await page.reload();
  assert.ok(answer?.fromServiceWorker(),'the offline worker supplied the page');
  assert.deepEqual(await play(),opening);
  assert.equal(await page.title(),title);
  assert.deepEqual(failed,[]);
  return list.files.length+' files, version '+list.version+', '+opening.key+' '+opening.digest;
});
else if(!only)console.log('note  there is no dist/game yet, so only the tiny site was tried');

await browser.close(); await host.stop(); rmSync(scratch,{recursive:true,force:true});
console.log(`${ran-bad} of ${ran} in ${((Date.now()-began)/1000).toFixed(0)} s, Chromium ${only?'(some)':''}`.trim());
process.exit(bad||!ran?1:0);
