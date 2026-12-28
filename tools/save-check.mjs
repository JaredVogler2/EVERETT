#!/usr/bin/env node
// Breaks the keeper on purpose, in a real browser, and looks whether the town is still there.
//   node tools/save-check.mjs                 everything, about a minute
//   node tools/save-check.mjs --only quota    the checks whose name holds that word
// Chromium only. It drives save.html through the dev server, so it needs no build.
import { chromium } from 'playwright';
import { crossingSave } from './crossing-save.mjs';
import {createServer} from 'vite';
import {mkdtempSync, readdirSync, readFileSync, rmSync, statSync, truncateSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const only=process.argv.includes('--only')?process.argv[process.argv.indexOf('--only')+1]:'';
const scratch=mkdtempSync(join(tmpdir(),'everett-save-'));
const server=await createServer({logLevel:'silent',server:{port:0,host:'127.0.0.1',hmr:false,allowedHosts:['plain.test']}});
await server.listen();
const port=server.httpServer.address().port, base='http://127.0.0.1:'+port;
const args=['--host-resolver-rules=MAP plain.test 127.0.0.1','--no-proxy-server'];     // nothing here leaves the machine
const began=Date.now(); let bad=0, ran=0;

// One browser at a time. Checks that need no killing share this one, each in a clean profile of its own.
let shared=null; const browser=async()=>shared??=await chromium.launch({args}); const rest=async()=>{await shared?.close(); shared=null;};
/** Anything a page complains about, or asks of the outside world, fails the check it happened in. */
const gripes=[]; const watch=page=>{
  page.on('pageerror',e=>gripes.push('PAGE ERROR '+e.message)); page.on('console',m=>{if(m.type()==='error'&&!/WebSocket|vite/i.test(m.text()))gripes.push('CONSOLE '+m.text());});      // the dev server talks to itself
  page.on('request',r=>{if(!/^(blob|data):/.test(r.url())&&!r.url().endsWith(':'+port+new URL(r.url()).pathname+new URL(r.url()).search))gripes.push('REQUEST '+r.url());}); return page;
};
// Vite's initial compilation can be slow on a shared builder. Only the
// fixture boot uses the longer timeout. All keeper deadlines stay intact.
const startup = Number(process.env.EVERETT_TEST_TIMEOUT) || 30000;
const enter=async(ctx,{url=base,before}={})=>{
  const page=watch(await ctx.newPage());
  if(before) await page.addInitScript(before);
  await page.goto(url+'/save.html', {timeout:startup});
  await page.waitForFunction(()=>document.title==='ready', null, {timeout:startup});
  return page;
};
const clean=async()=>(await browser()).newContext();
/** A profile on the disk, which outlives the browser that uses it. */
const profile=name=>{
  const dir=join(scratch,name); let ctx;
  /** Only processes we started, told apart by the directory we gave them. */
  const mine=()=>readdirSync('/proc').filter(p=>/^\d+$/.test(p)).filter(p=>{try{return readFileSync(`/proc/${p}/cmdline`,'utf8').split('\0').includes('--user-data-dir='+dir);}catch{return false;}});
  return {
    open:async()=>{
      ctx=await chromium.launchPersistentContext(dir,{args,timeout:startup});
      try{return await enter(ctx);}catch(e){await ctx.close();throw e;}
    },
    /** The lights go out. Nothing is told, nothing is flushed. */
    kill:async()=>{
      if(process.platform==='linux'){const pids=mine(); assert.ok(pids.length,'found our own browser'); for(const p of pids)process.kill(Number(p),'SIGKILL');}
      else await (await ctx.browser().newBrowserCDPSession()).send('Browser.crash').catch(()=>{});
      await ctx.close().catch(()=>{}); while(process.platform==='linux'&&mine().length)await new Promise(r=>setTimeout(r,20));
    },
    close:()=>ctx.close(),
    /** The files Chromium keeps large values in, oldest first. */
    files:()=>readdirSync(join(dir,'Default','IndexedDB'),{recursive:true}).map(f=>join(dir,'Default','IndexedDB',f)).filter(f=>/\.blob\/\d+\/[0-9a-f]+\/[0-9a-f]+$/.test(f)&&statSync(f).isFile()).sort((a,b)=>parseInt(a.split('/').pop(),16)-parseInt(b.split('/').pop(),16)),
  };
};
const check=async(name,job)=>{
  if(only&&!name.includes(only))return; const t=Date.now(); ran++;
  try{gripes.length=0; const note=await job(); assert.deepEqual(gripes,[]); console.log(`ok    ${name}${note?' · '+note:''} (${Date.now()-t} ms)`);}
  catch(e){bad++; console.error(`FAIL  ${name}\n${String(e?.stack??e).split('\n').slice(0,12).join('\n')}`);}
};
const same=async(page,turn,more={})=>page.evaluate(async([turn,more])=>{const r=await (globalThis.k??=bench.createKeeper()).load('auto'); if(!r.ok)return r; return {ok:true,turn:r.doc.turn,recovered:r.recovered,same:await bench.digest(r.doc)===await bench.digest(bench.make(turn??r.doc.turn,more))};},[turn,more]);

// ---- the lights go out ----
for (const [at, size, previous] of [['nell/bell',64,false],['kit/token',7,false],['ruth/gate',137,false],['kit/token',23,true]]) {
  await check('last ferry, interrupted at '+at+', batch '+size+(previous?', rules 6 export':''), async()=>{
    await rest();
    return crossingSave(profile,at,size,previous,startup);
  });
}

await check('killed at every point of a save, the town still opens',async()=>{
  await rest(); const p=profile('points'), size={mb:1,branches:3}; let page=await p.open(), turn=1; const seen=[];
  for(const point of ['write','written','verified','pointed','swept']){
    assert.deepEqual(await page.evaluate(async([turn,size])=>{globalThis.k=bench.createKeeper(); return (await k.save(bench.make(turn,size))).ok;},[turn,size]),true);
    await page.evaluate(([point,turn,size])=>{void bench.stalls(point).save(bench.make(turn,size));},[point,turn+1,size]);
    await page.waitForFunction(p=>document.title==='at '+p,point);
    await p.kill(); page=await p.open();
    const landed=point==='pointed'||point==='swept', want=landed?turn+1:turn;
    assert.deepEqual(await same(page,want,size),{ok:true,turn:want,recovered:false,same:true},`stopped at ${point}`);
    seen.push(`${point} → ${landed?'new':'last'}`); turn+=2;
  }
  const left=await page.evaluate(async()=>{await k.save(bench.make(50)); await k.save(bench.make(51)); return [await k.sizes(),(await bench.peek('bodies')).length,(await bench.peek('blocks')).length];});
  assert.deepEqual([left[0].saves,left[0].blocks,left[1],left[2]],[2,0,2,0],'and the leavings are swept up'); await p.close();
  return seen.join(', ');
});
await check('killed at any moment, nothing that was called saved is lost',async()=>{
  await rest(); const p=profile('moments'); let page=await p.open(), turn=0; const seen=[];
  for(let round=0;round<6;round++){
    let acked=turn; page.on('console',m=>{const n=/^saved (\d+)$/.exec(m.text()); if(n)acked=Number(n[1]);});
    await page.evaluate(from=>{const k=bench.createKeeper(); void (async()=>{for(let n=from+1;;n++){const r=await k.save(bench.make(n,{mb:.5,branches:2})); if(r.ok)console.log('saved '+n);}})();},turn);
    await new Promise(r=>setTimeout(r,250+(round*457)%700)); await p.kill(); const promised=acked; page=await p.open();
    const r=await same(page,null,{mb:.5,branches:2}); if(!promised&&!r.ok){seen.push('nothing yet');continue;}
    assert.ok(r.ok&&r.same&&!r.recovered,JSON.stringify(r)); assert.ok(r.turn>=promised&&r.turn<=promised+2,`opened ${r.turn}, was told ${promised}`); turn=r.turn; seen.push(`${promised}→${r.turn}`);
  }
  await p.close(); return 'told → opened '+seen.join(', ');
});

// ---- two tabs ----
await check('two tabs: one writes, the other is told and keeps its town',async()=>{
  const ctx=await clean(), a=await enter(ctx), b=await enter(ctx);
  await a.evaluate(async()=>{globalThis.k=bench.createKeeper(); globalThis.told=0; k.onElsewhere(()=>{told++;}); await k.open(); await k.save(bench.make(1));});
  await b.evaluate(async()=>{globalThis.k=bench.createKeeper(); await k.open(); await k.list();});
  assert.equal(await a.evaluate(async()=>(await k.save(bench.make(2))).ok),true,'a title page takes nothing');
  assert.equal((await same(b,2)).same,true); await a.waitForFunction(()=>told===1,null,{timeout:2000});
  assert.deepEqual(await a.evaluate(async()=>{const r=await k.save(bench.make(3)), file=await k.exportFile(bench.make(3)), back=await k.importFile(file); return [r.ok,r.trouble,k.trouble,back.ok&&back.doc.turn,told];}),[false,'elsewhere','elsewhere',3,1]);
  assert.equal(await b.evaluate(async()=>(await k.save(bench.make(9))).ok),true);
  assert.deepEqual(await a.evaluate(async()=>[await k.open(),(await k.load('auto')).doc.turn,(await k.save(bench.make(10))).ok]),['none',9,true]);
  await b.waitForFunction(()=>k.trouble==='elsewhere',null,{timeout:2000}); await ctx.close();
});
await check('two tabs: one asleep in the middle of a save cannot undo the other',async()=>{
  const ctx=await clean(), a=await enter(ctx), b=await enter(ctx);
  await a.evaluate(async()=>{await bench.createKeeper().save(bench.make(1,{mb:.5})); const wake=new Promise(r=>{globalThis.wake=r;}); globalThis.late=bench.createKeeper({fault:p=>{if(p==='verified'){document.title='asleep';return wake;}}}).save(bench.make(2,{mb:.5}));});
  await a.waitForFunction(()=>document.title==='asleep');
  const [turn,ok,first,rest]=await b.evaluate(async()=>{globalThis.k=bench.createKeeper({patience:400}); const t=performance.now(), r=await k.load('auto'), u=performance.now(); await k.save(bench.make(20)); return [r.doc.turn,(await k.save(bench.make(21))).ok,u-t,performance.now()-u];});
  assert.deepEqual([turn,ok],[1,true]); assert.ok(first>=390&&rest<390,`it waits for the sleeper once, ${first|0} ms, and not again, ${rest|0} ms`);
  assert.equal(await a.evaluate(async()=>{wake(); return (await late).trouble;}),'elsewhere'); assert.equal((await same(b,21)).same,true);
  // And when the other has only opened the town, and has not written a word yet.
  await a.evaluate(async()=>{document.title='ready'; await bench.createKeeper().save(bench.make(30)); const wake=new Promise(r=>{globalThis.wake=r;}); globalThis.late=bench.createKeeper({fault:p=>{if(p==='verified'){document.title='asleep';return wake;}}}).save(bench.make(31));}); await a.waitForFunction(()=>document.title==='asleep');
  assert.equal(await b.evaluate(async()=>{await k.open(); return (await k.load('auto')).doc.turn;}),30); assert.equal(await a.evaluate(async()=>{wake(); return (await late).trouble;}),'elsewhere');
  assert.deepEqual(await b.evaluate(async()=>{await k.save(bench.make(32)); const [[,s]]=await bench.peek('slots'); return (await bench.peek('gens')).map(([g,r])=>[r.turn,g===s.active,g===s.previous]);}),[[30,false,true],[32,true,false]]); await ctx.close();
});
await check('two tabs in a browser with no channel and no locks: the pen alone keeps them apart',async()=>{
  const ctx=await clean(), before=()=>{delete globalThis.BroadcastChannel; Object.defineProperty(navigator,'locks',{value:undefined});}, a=await enter(ctx,{before}), b=await enter(ctx,{before});
  await a.evaluate(async()=>{globalThis.k=bench.createKeeper(); globalThis.told=0; k.onElsewhere(()=>{told++;}); await k.save(bench.make(1));}); assert.equal((await same(b,1)).same,true); assert.equal(await b.evaluate(async()=>(await k.save(bench.make(5))).ok),true);
  assert.deepEqual(await a.evaluate(async()=>{const n=async()=>(await bench.peek('bodies')).length, before=await n(); return [(await k.save(bench.make(2))).ok,told,await n()-before];}),[false,1,0],'it is told by the disk itself, and leaves nothing behind'); assert.equal((await same(b,5)).same,true); await ctx.close();
});
await check('a tab closed in the middle of a save leaves the last one',async()=>{
  const ctx=await clean(), a=await enter(ctx); await a.evaluate(async()=>{await bench.createKeeper().save(bench.make(1)); void bench.stalls('written').save(bench.make(2));}); await a.waitForFunction(()=>document.title==='at written'); await a.close();
  assert.deepEqual(await same(await enter(ctx),1),{ok:true,turn:1,recovered:false,same:true}); await ctx.close();
});

// ---- a browser that will not ----
const throws=()=>Object.defineProperty(globalThis,'indexedDB',{get(){throw new DOMException('The operation is insecure.','SecurityError');}});
const refuses=()=>{IDBFactory.prototype.open=()=>{const r={error:new DOMException('A mutation operation was attempted on a database that did not allow mutations.','InvalidStateError')}; setTimeout(()=>r.onerror?.({})); return r;};};
const silent=()=>{IDBFactory.prototype.open=()=>({});};
await check('storage blocked, refused or silent: the game goes on and does not pretend',async()=>{
  const seen=[];
  for(const [before,want] of [[throws,'blocked'],[refuses,'private'],[silent,'blocked']]){
    const ctx=await clean(), page=await enter(ctx,{before});
    const r=await page.evaluate(async()=>{const k=bench.createKeeper({patience:300}), out=[await k.open()]; const s=await k.save(bench.make(3,{mb:.2})), l=await k.load('auto'), f=await k.importFile(await k.exportFile(bench.make(3,{mb:.2}))); return [...out,s.ok,s.trouble,s.held,s.why,(await k.list()).map(x=>[x.slot,x.held]),l.ok&&await bench.digest(l.doc)===await bench.digest(bench.make(3,{mb:.2})),f.ok&&f.doc.turn];});
    assert.deepEqual([r[0],r[1],r[2],r[3],r[5],r[6],r[7]],[want,false,want,true,[['auto',true]],true,3]); assert.match(r[4],/tab is open\.|A private window/); seen.push(want); await ctx.close();
  }
  return seen.join(', ');
});
await check('a timed-out pen claim cannot take effect later',async()=>{
  const ctx=await clean(), page=await enter(ctx);
  const result=await page.evaluate(async()=>{
    const {Disk}=await import('/src/save/disk.ts');
    const disk=new Disk('delayed',1000,()=>{});
    await disk.claim('first');
    const db=await new Promise((yes,no)=>{
      const r=indexedDB.open('delayed');
      r.onsuccess=()=>yes(r.result); r.onerror=()=>no(r.error);
    });
    // Keep a real readwrite transaction ahead of the next claim. A connection
    // can close with a write still queued, so read the pen from this other one.
    const tx=db.transaction('meta','readwrite'), store=tx.objectStore('meta');
    let waiting=true, error='';
    const hold=()=>{store.get('pen').onsuccess=()=>{if(waiting)hold();};};
    hold();
    try { await disk.claim('late'); } catch(e) { error=e.name; } finally { waiting=false; }
    const get=()=>new Promise((yes,no)=>{
      const r=db.transaction('meta').objectStore('meta').get('pen');
      r.onsuccess=()=>yes(r.result); r.onerror=()=>no(r.error);
    });
    const before=await get(); await disk.claim('fresh'); const after=await get();
    db.close(); disk.close();
    return [error,before,after];
  });
  assert.deepEqual(result,['TimeoutError','first','fresh']);
  await ctx.close();
});
await check('quota: checkpoints go first, then it says so, and the last good save stays',async()=>{
  const ctx=await clean(), page=await enter(ctx), cdp=await ctx.newCDPSession(page); await cdp.send('Storage.overrideQuotaForOrigin',{origin:base,quotaSize:1_500_000});
  const r=await page.evaluate(async()=>{
    globalThis.k=bench.createKeeper(); const noise=n=>Array.from({length:n},()=>Math.floor(Math.random()*2**32)), out={}; out.open=await k.open();
    out.lean=await k.save(bench.make(1,{mb:6})); out.back=await k.load('auto').then(r=>[r.ok,r.doc.turn,r.doc.shelves===undefined,k.trouble]);
    const big={...bench.make(2),game:{seed:7,noise:noise(400_000)}}; out.full=await k.save(big); out.trouble=k.trouble; out.list=(await k.list()).map(x=>[x.turn,!!x.held]);
    const other=bench.createKeeper(); out.disk=(await other.list()).map(x=>[x.turn,x.good]); other.close(); return out;
  });
  assert.equal(r.open,'none'); assert.equal(r.lean.ok,true); assert.match(r.lean.note,/story itself/); assert.deepEqual(r.back,[true,1,true,'none']);
  assert.deepEqual([r.full.ok,r.full.trouble,r.full.held,r.trouble],[false,'full',true,'full']); assert.deepEqual(r.list,[[2,true]]); assert.deepEqual(r.disk,[[1,true]]);
  await cdp.send('Storage.overrideQuotaForOrigin',{origin:base}); assert.deepEqual(await page.evaluate(async()=>{const r=await k.save(bench.make(3,{mb:3})); return [r.ok,r.note??'',k.trouble,(await k.list()).map(x=>[x.turn,!!x.held])];}),[true,'','none',[[3,false]]]); await ctx.close();
});

// ---- the floor goes ----
await check('the database is cleared, deleted, and deleted in the middle of a save',async()=>{
  const ctx=await clean(), page=await enter(ctx), other=await enter(ctx), cdp=await ctx.newCDPSession(page), size={mb:1,branches:2};
  await page.evaluate(async size=>{globalThis.k=bench.createKeeper(); await k.save(bench.make(1,size));},size);
  await cdp.send('Storage.clearDataForOrigin',{origin:base,storageTypes:'indexeddb'});
  assert.deepEqual(await page.evaluate(async size=>{const r=await k.save(bench.make(2,size)); return [r.ok,k.trouble];},size),[true,'none']); assert.equal((await same(page,2,size)).same,true);
  const gone=()=>other.evaluate(()=>new Promise((yes,no)=>{const r=indexedDB.deleteDatabase(bench.named('saves')); r.onsuccess=()=>yes('deleted'); r.onerror=()=>no(r.error); setTimeout(()=>yes('still waiting'),1500);}));
  assert.equal(await gone(),'deleted','we step aside at once'); assert.equal(await page.evaluate(async size=>(await k.save(bench.make(3,size))).ok,size),true); assert.equal((await same(page,3,size)).same,true);
  for(const point of ['written','verified'])assert.deepEqual(await page.evaluate(async([point,size])=>{
    let once=true; const j=bench.createKeeper({fault:p=>{if(p!==point||!once)return; once=false; return new Promise((yes,no)=>{const r=indexedDB.deleteDatabase(bench.named('saves')); r.onsuccess=()=>yes(); r.onerror=()=>no(r.error);});}});
    const r=await j.save(bench.make(4,size)), l=await j.load('auto'); return [r.ok,l.ok&&await bench.digest(l.doc)===await bench.digest(bench.make(4,size))];
  },[point,size]),[true,true],point);
  await ctx.close();
});
await check('the database is emptied at any moment of a save, and the town is written all the same',async()=>{
  const ctx=await clean(), page=await enter(ctx), cdp=await ctx.newCDPSession(page), size={mb:2,branches:3}; await page.evaluate(()=>{globalThis.k=bench.createKeeper();});
  for(let n=1;n<=16;n++){
    const saving=page.evaluate(async([n,size])=>{const r=await k.save(bench.make(n,size)); return [r.ok,r.why??'',k.trouble];},[n,size]); await new Promise(r=>setTimeout(r,n*3%50));
    await cdp.send('Storage.clearDataForOrigin',{origin:base,storageTypes:'indexeddb'}); assert.deepEqual(await saving,[true,'','none'],`round ${n}`);
  }
  assert.equal(await page.evaluate(async size=>(await k.save(bench.make(40,size))).ok,size),true); assert.equal((await same(page,40,size)).same,true); await ctx.close();
});
await check('damage on the disk: the one before is opened, and nothing is thrown away',async()=>{
  const ctx=await clean(), page=await enter(ctx);
  const r=await page.evaluate(async()=>{
    const spoil=b=>{const c=new Uint8Array(b.slice(0)); c[c.length>>1]^=1; return c.buffer;}, open=async()=>{const k=bench.createKeeper(), l=(await k.list()).map(x=>[x.turn,x.good]), r=await k.load('auto'); k.close(); return [l,r.ok?[r.doc.turn,r.recovered,r.note??'']:r.why];}, out=[], k=bench.createKeeper();
    for(const n of [1,2])await k.save(bench.make(n,{mb:1})); k.close();
    const row=(await bench.peek('gens')).at(-1)[1]; await bench.poke('blocks',row.refs[3][0],spoil); out.push(await open());
    const [slot]=(await bench.peek('slots')).map(([,v])=>v); await bench.poke('bodies',slot.active,spoil); out.push(await open()); await bench.poke('bodies',slot.previous,spoil); out.push(await open(),(await bench.peek('bodies')).length); return out;
  });
  assert.deepEqual(r[0].slice(0,1),[[[2,true]]]); assert.equal(r[0][1][1],true); assert.match(r[0][1][2],/checkpoints/); assert.deepEqual([r[1][0],r[1][1].slice(0,2)],[[[1,true]],[1,true]]); assert.deepEqual(r[2][0],[[2,false]]); assert.match(r[2][1],/Every copy/); assert.equal(r[3],2); await ctx.close();
});

await check('a file under the browser goes missing, is cut short, or changes: one save is lost, and not the town',async()=>{
  await rest(); const p=profile('files'), seen=[]; let page=await p.open(), turn=1;
  const ways={
    'body missing':f=>rmSync(f), 'body cut short':f=>truncateSync(f,statSync(f).size>>1), 'body changed':f=>{const b=readFileSync(f); b[b.length>>1]^=0xff; writeFileSync(f,b);}, 'row missing':f=>rmSync(f),
  };
  for(const [name,harm] of Object.entries(ways)){
    // Only large values get a file. A town this long has one for its body. A row needs something heavy tied to it.
    await page.evaluate(async([turn,row])=>{
      const noise=n=>Array.from({length:n},()=>Math.floor(Math.random()*2**32)), k=globalThis.k=bench.createKeeper(); await k.remove('auto');
      for(const t of [turn,turn+1])await k.save({...bench.make(t),game:{seed:7,noise:noise(row?10:60_000)}}); k.close();
      if(row){const [[,slot]]=await bench.peek('slots'); await bench.poke('gens',slot.active,v=>({...v,pad:noise(200_000).join()}));}
    },[turn,name.startsWith('row')]);
    await p.close(); const files=p.files(); assert.ok(files.length,name+': it has a file of its own'); harm(files.at(-1)); page=await p.open();
    const r=await page.evaluate(async turn=>{
      globalThis.k=bench.createKeeper(); const out=[(await k.list()).map(x=>[x.turn,x.good])], l=await k.load('auto'); out.push(l.ok&&[l.doc.turn,l.recovered]); for(const t of [turn+2,turn+3])out.push((await k.save(bench.make(t))).ok); out.push(k.trouble);
      const j=bench.createKeeper(), last=await j.load('auto'); out.push(last.ok&&[last.doc.turn,last.recovered],(await bench.peek('gens').catch(()=>[])).length); j.close(); return out;
    },turn);
    assert.deepEqual(r,[[[turn,true]],[turn,true],true,true,'none',[turn+3,false],2],name); seen.push(name); turn+=4;
  }
  await p.close(); return seen.join(', ');
});

// ---- other versions ----
await check('a town from an old format is brought forward on a copy, and the original stays byte for byte',async()=>{
  const ctx=await clean(), page=await enter(ctx), bytes=[...readFileSync(new URL('../test/save/format0.everett',import.meta.url))];
  const r=await page.evaluate(async bytes=>{
    const mark=await bench.plant(new Blob([new Uint8Array(bytes)]),0), body=async()=>bench.sum(new Uint8Array((await bench.peek('bodies'))[0][1])), k=bench.createKeeper({steps:bench.old.steps}), plain=bench.createKeeper(), out={};
    out.without=[(await plain.list()).map(x=>x.good),(await plain.load('auto')).ok]; out.listed=(await k.list()).map(x=>[x.turn,x.good]); const l=await k.load('auto'); out.same=l.ok&&await bench.digest(l.doc)===await bench.digest(bench.old.brought);
    for(const n of [13,14,15,16])await k.save({...l.doc,turn:n}); const again=await k.load('auto'); out.now=[again.doc.turn,again.doc.stamp.format]; out.kept=await body()===mark; out.saves=(await k.sizes()).saves; return out;
  },bytes);
  assert.deepEqual(r,{without:[[false],false],listed:[[12,true]],same:true,now:[16,1],kept:true,saves:3}); await ctx.close();
});
await check('a newer version: its towns are listed and refused, its layout is never written to',async()=>{
  const ctx=await clean(), page=await enter(ctx), other=await enter(ctx);
  const r=await page.evaluate(async()=>{
    const v2=bench.createKeeper({format:2}), doc={...bench.make(90,{mb:.3}),stamp:{format:2,rules:'r2',content:'c2',build:'later'}}; await v2.save(doc); v2.close(); const all=async()=>bench.digest(await bench.peek('bodies')), before=await all(); globalThis.k=bench.createKeeper(); globalThis.told=0; k.onElsewhere(()=>{told++;});
    const l=await k.list(), r=await k.load('auto'); const untouched=await all()===before; for(const n of [1,2,3])await k.save(bench.make(n,{id:'town-b'})); return [l.map(x=>[x.turn,x.good,x.why]),r,untouched,(await k.list()).map(x=>[x.slot,x.turn,x.good])];
  });
  assert.deepEqual(r[0].map(x=>x.slice(0,2)),[[90,false]]); assert.equal(r[1].ok,false); assert.match(r[1].why,/^A newer version/); assert.equal(r[2],true); assert.deepEqual(r[3].sort(),[['auto',3,true],['before',90,false]]);
  // Now a newer build in the other tab changes the stores themselves.
  await other.evaluate(()=>new Promise((yes,no)=>{const r=indexedDB.open(bench.named('saves'),2); r.onupgradeneeded=()=>r.result.createObjectStore('letters'); r.onsuccess=()=>{r.result.close(); yes();}; r.onerror=()=>no(r.error);}));
  const s=await page.evaluate(async()=>{await new Promise(r=>setTimeout(r,50)); const all=async()=>bench.digest([await bench.peek('bodies'),await bench.peek('slots'),await bench.peek('meta')]), before=await all(), out=[told]; out.push(await k.open()); const s=await k.save(bench.make(4,{id:'town-b'})); out.push(s.ok,s.why,(await k.list()).filter(x=>!x.held).map(x=>x.slot).sort(),await all()===before); return out;});
  assert.deepEqual([s[0],s[1],s[2],s[4],s[5]],[1,'blocked',false,['before'],true]); assert.match(s[3],/^A newer version/); await ctx.close();
});

// ---- carried by hand ----
await check('exported, carried to a clean browser, chosen as a file, and the same',async()=>{
  const from=await clean(), a=await enter(from), size={mb:4,branches:10};
  const {b64,name,want,size:n}=await a.evaluate(async size=>{const k=bench.createKeeper(); await k.save(bench.make(60,size)); const r=await k.load('auto'), f=await k.exportFile(r.doc), b=new Uint8Array(await f.arrayBuffer()); let s=''; for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192)); return {b64:btoa(s),name:'town.everett',want:await bench.digest(r.doc),size:f.size};},size); await from.close();
  const buffer=Buffer.from(b64,'base64');
  for(const url of [base,'http://plain.test:'+port]){             // the second is not a secure page, so the browser lends it neither checksums nor locks
    const to=await clean(), page=await enter(to,{url}); await page.evaluate(()=>{const i=document.createElement('input'); i.type='file'; document.body.append(i);}); await page.setInputFiles('input',{name,mimeType:'application/octet-stream',buffer});
    const r=await page.evaluate(async()=>{const k=bench.createKeeper(), r=await k.importFile(document.querySelector('input').files[0]), none=await k.list(); if(!r.ok)return r; await k.save(r.doc); const l=await k.load('auto'); return [isSecureContext,!!crypto.subtle,none.length,r.note,await bench.digest(r.doc),await bench.digest(l.doc),(await k.sizes()).saves];});
    const secure=url===base; assert.deepEqual(r,[secure,secure,0,'Wren, Friday 14 October, 6:08 pm.',want,want,1],url); await to.close();
  }
  return `${(n/1024).toFixed(0)} KB`;
});
await check('the keeper works from inside a worker, and page and worker are two tabs to it',async()=>{
  const ctx=await clean(), page=await enter(ctx);
  const r=await page.evaluate(async()=>{
    const src=`import {createKeeper} from '${location.origin}/src/save/index.ts'; import {make} from '${location.origin}/src/save-bench.ts';
      let k; try{createKeeper();}catch(e){postMessage(e.message);} onmessage=async e=>{k??=createKeeper({path:e.data.path}); if(e.data.save)postMessage(await k.save(make(e.data.save,{mb:.5}))); else postMessage((await k.load('auto')).doc.turn);};`;
    const w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})),{type:'module'}), next=()=>new Promise((yes,no)=>{w.onmessage=e=>yes(e.data); w.onerror=e=>no(Error(e.message));}), out=[]; out.push(await next());
    const say=m=>{const p=next(); w.postMessage({path:bench.homePath(),...m}); return p;}; out.push((await say({save:3})).ok); const k=bench.createKeeper(), l=await k.load('auto'); out.push(l.doc.turn,await bench.digest(l.doc)===await bench.digest(bench.make(3,{mb:.5}))); await k.save(bench.make(4));
    out.push((await say({save:5})).trouble,await say({})); w.terminate(); return out;
  });
  assert.match(r[0],/^A worker cannot see where/); assert.deepEqual(r.slice(1),[true,3,true,'elsewhere',4]); await ctx.close();
});
await check('in development nothing is kept offline',async()=>{
  const ctx=await clean(), page=await enter(ctx); assert.deepEqual(await page.evaluate(async()=>{const o=await import('/src/save/offline.ts'); return [o.offlineState(),await o.startOffline(),await o.takeUpdate(),(await navigator.serviceWorker.getRegistrations()).length];}),['unsupported','unsupported',false,0]); await ctx.close();
});
await check('nothing that is not ours is touched',async()=>{
  const ctx=await clean(), page=await enter(ctx);
  const r=await page.evaluate(async()=>{
    const put=name=>new Promise((yes,no)=>{const r=indexedDB.open(name,3); r.onupgradeneeded=()=>{const s=r.result.createObjectStore('slots'); s.put({theirs:true},'auto');}; r.onsuccess=()=>{r.result.close();yes();}; r.onerror=()=>no(r.error);});
    for(const n of ['everett','saves','everett /other/ saves','everett /save/ saves'])await put(n); for(const n of ['everett','everett /other/ files 1'])await (await caches.open(n)).put('/x',new Response('theirs')); localStorage.setItem('prefs','theirs'); localStorage.setItem('everett','theirs');
    const look=async()=>JSON.stringify([(await indexedDB.databases()).filter(d=>d.name!==bench.named('saves')).map(d=>[d.name,d.version]).sort(),await Promise.all(['everett','saves','everett /other/ saves','everett /save/ saves'].map(n=>bench.peek('slots',n))),await Promise.all((await caches.keys()).map(async n=>[n,await (await (await caches.open(n)).match('/x')).text()])),Object.entries(localStorage).sort()]), before=await look();
    const k=bench.createKeeper(); await k.open(); for(const n of [1,2,3])await k.save(bench.make(n,{mb:.3})); await k.save(bench.make(0,{id:'town-b'})); await k.copy('auto','x'); for(const s of ['auto','before','x'])await k.remove(s); k.close(); return [before===await look(),(before.match(/theirs/g)??[]).length,bench.named('saves')];
  });
  assert.deepEqual(r,[true,8,'everett / saves']); await ctx.close();
});
await check('how long a player waits',async()=>{
  const ctx=await clean(), page=await enter(ctx), rows=[]; for(const [mb,branches] of [[1,1],[10,10]])rows.push(await page.evaluate(([mb,b])=>bench.measure(mb,b),[mb,branches])); await ctx.close(); console.table(rows);
  assert.ok(rows[1]['kept MB']<rows[1]['unshared MB']*.4,'ten branches share one past');
});

await rest(); await server.close(); rmSync(scratch,{recursive:true,force:true});
console.log(`${ran-bad} of ${ran} in ${((Date.now()-began)/1000).toFixed(0)} s, Chromium ${only?'(some)':''}`.trim());
process.exit(bad||!ran?1:0);
