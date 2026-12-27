#!/usr/bin/env node
// Comes in by the door, puts the game down in every way there is, and looks
// whether the town is exactly where somebody left it. A real build, a real browser.
//   node tools/pause-check.mjs                 everything, about two minutes
//   node tools/pause-check.mjs --only tabs     the checks whose name holds that word
//   node tools/pause-check.mjs --site dir      a build that is already there, so none is made
//   node tools/pause-check.mjs --shots dir     and keeps pictures of what it saw
// Chromium only. One browser, two people in it at a time, each with a clean profile.
import { chromium } from 'playwright';
import { angle, slow } from './gl.mjs';
import {createServer} from 'node:http';
import {build} from 'vite';
import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {tmpdir} from 'node:os';
import {extname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {precache} from './precache.mjs';

const flag=k=>process.argv.includes('--'+k)?process.argv[process.argv.indexOf('--'+k)+1]??'':'';
const only=flag('only'), shots=flag('shots'), repo=fileURLToPath(new URL('..',import.meta.url)), scratch=mkdtempSync(join(tmpdir(),'everett-pause-')), began=Date.now(); if(shots)mkdirSync(shots,{recursive:true});

// ---- a host ----
let site=flag('site')&&resolve(flag('site'));
if(!site){site=join(scratch,'site'); await build({root:repo,logLevel:'error',build:{outDir:site,emptyOutDir:true}}); await precache(site);}
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'}, packed=new Map();
/** Each check that needs a different game to be served gets a directory of its own, so that nobody else notices. */
const roots=new Map([['/',site],['/everett/',site]]), away=[]; let dropped=0;
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://x');
  if(url.pathname==='/everett'){res.writeHead(308,{location:'/everett/'+url.search}).end();return;}
  let path; try{path=decodeURIComponent(url.pathname);}catch{res.writeHead(400).end();return;}
  const at=[...roots.keys()].filter(p=>path.startsWith(p)).sort((a,b)=>b.length-a.length)[0], file=at&&join(roots.get(at),path.slice(at.length)||'index.html');
  if(!file||!file.startsWith(roots.get(at)+sep)||!existsSync(file)||!statSync(file).isFile()){res.writeHead(404).end('nothing here');return;}
  const ext=extname(file), key=file+statSync(file).mtimeMs; if(!packed.has(key))packed.set(key,gzipSync(readFileSync(file),{level:4})); res.writeHead(200,{'content-type':TYPES[ext]??'application/octet-stream','content-encoding':'gzip','cache-control':'no-cache'}).end(packed.get(key));
});
await new Promise(done=>server.listen(0,'127.0.0.1',done)); const base=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({args:[...angle,'--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});

// ---- somebody who plays ----
/** What runs in the page. Everything goes through the same doors the player's own hands go through, only faster. */
const helpers=()=>{
  globalThis.at={
    asked:()=>{const e=globalThis.everett; return !!e?.frame&&!e.down&&(e.drawn?!e.performer.playing&&!e.busy&&(e.handles.count>0||e.held):!e.busy);},
    async how(){const e=everett; return {key:e.frame.view.key,length:e.frame.length,digest:await e.link.ask({k:'digest'})};},
    /** As whoever it is would have done, until a question of that name or for so many answers. */
    async live(until,most=400){const e=everett; for(let i=0;i<most;i++){if(typeof until==='number'?i>=until:e.frame.view.key.startsWith(until))return e.frame.view.key; const id=await e.link.ask({k:'habit'}); await e.submit(e.frame.view.acts.find(a=>a.id===id));} throw Error('never got to '+until);},
    /** Everything done before this is down by now. On a slow disk small answers wait a few seconds, unless the tab is hidden, so it is told that it is. */
    kept:()=>{dispatchEvent(new Event('pagehide')); return everett.link.ask({k:'keep',ask:{do:'list'}});},
    // What cannot be reached with a finger, or is wider than the page.
    small(root){return [...document.querySelectorAll(root+' :is(button,summary,input:not([type=radio],[type=checkbox],[hidden]),label:has(input[type=radio]),label.set)')].filter(e=>e.offsetParent).map(e=>({e,r:e.getBoundingClientRect()})).filter(({r})=>r.height<43.5||r.width<43.5).map(({e,r})=>`${(e.textContent||e.type).trim().slice(0,30)} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`);},
    wide(root){const w=document.documentElement.clientWidth; return [...document.querySelectorAll(root+', '+root+' *')].filter(e=>e.offsetParent&&!e.closest('[hidden]')).filter(e=>{const r=e.getBoundingClientRect(); return r.width>0&&(r.right>w+.5||r.left<-.5||(!e.childElementCount&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'));}).map(e=>`${e.tagName}.${e.className} ${(e.textContent??'').trim().slice(0,30)}`);},
  };
};
/** A person with a browser of their own. Anything a page complains about, or asks of the outside world, fails the check it happened in. */
const person=async(gripes,{size=[360,640],init,...more}={})=>{
  // Drawn at half the size when nobody is going to look at it. There is no graphics card here, and it is the drawing that takes the time.
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:shots?1:.5,...more}); await ctx.addInitScript(helpers); if(init)await ctx.addInitScript(init);
  const open=async(query='',path='',loud=false)=>{
    const page=await ctx.newPage(); (gripes.pages??=[]).push(page); page.setDefaultTimeout(PATIENCE);
    page.on('pageerror',e=>gripes.push('PAGE ERROR '+e.message+' '+(e.stack??'').split('\n').slice(1,3).join(' '))); page.on('console',m=>{if(m.type()==='error'&&!page.expected?.test(m.text()))gripes.push('CONSOLE '+m.text().slice(0,300));});
    page.on('request',r=>{if(/^http/.test(r.url())&&!r.url().startsWith(base)){gripes.push('REQUEST '+r.url()); away.push(r.url());}});
    // A browser this short of processor now and then lets go of a page it has only just asked for. Asked for again, and counted.
    for(const k of ['goto','reload']){const go=page[k].bind(page); page[k]=async(...a)=>{try{return await go(...a);}catch(e){if(!/ERR_ABORTED/.test(e.message))throw e; dropped++; return go(...a);}};}
    await page.goto(`${base}${path}?tier=low${loud?'':'&silent'}&rush=12${query}`); return page;
  };
  return {ctx,open};
};
/** A machine that is busy with something else is slow, and that is not what is being looked at here. */
const READ='&read', PATIENCE=slow||90_000;
const asked=page=>page.waitForFunction(()=>at.asked(),null,{timeout:2*PATIENCE,polling:50});
const how=page=>page.evaluate(()=>at.how()), live=(page,until)=>page.evaluate(u=>at.live(u),until), kept=page=>page.evaluate(()=>at.kept());
const press=(page,name,root='dialog[open], #door, .notice')=>page.locator(root).getByRole('button',{name,exact:typeof name==='string'}).first().click();
const text=(page,sel)=>page.locator(sel).first().innerText(), focus=page=>page.evaluate(()=>{const e=document.activeElement; return e===document.body?'':e.dataset.go??e.dataset.id??(e.textContent?.trim().slice(0,40)||e.className||e.type);});
/** Coming in for the first time. */
const begin=async page=>{await page.locator('#door .yes').click(); await page.waitForFunction(()=>!document.querySelector('#door')); await asked(page);};
/** Coming back: the place is there behind the words before anything is pressed. */
const back=async page=>{await page.waitForSelector('#door.known .yes'); if(await page.evaluate(()=>everett.drawn))await page.waitForSelector('#door.lit');};
const goOn=async page=>{await back(page); await page.locator('#door .yes').click(); await page.waitForFunction(()=>!document.querySelector('#door')); await asked(page);};
const down=async(page,place)=>{await page.evaluate(()=>everett.ondoor(null)); await page.waitForSelector('dialog.down[open]'); if(place){await page.locator(`[data-go=${place}]`).click(); await page.waitForSelector(`dialog.down[data-at=${place}]`);}};
/** Pick it up again, from however far in, and wait until the browser has walked back as well. */
const up=async page=>{while(await page.evaluate(()=>document.querySelector('dialog.down').open)){await page.keyboard.press('Escape'); await page.waitForTimeout(30);} await page.waitForFunction(()=>!everett.down&&history.state===null);};
/** The same game with something done to it first, in the worker that keeps the towns. The page cannot reach in there. */
const tampered=(path,code)=>{const to=join(scratch,path); cpSync(site,to,{recursive:true}); const files=readdirSync(join(to,'assets')).filter(f=>/^host-.*\.js$/.test(f)); assert.ok(files.length); for(const f of files){const p=join(to,'assets',f); writeFileSync(p,code+'\n'+readFileSync(p,'utf8'));} roots.set(`/${path}/`,to); return path+'/';};
const picture=async(page,name)=>{
  if(!shots)return;
  // On a busy renderer a wall-clock delay can end before the first opaque
  // frame of the dialog. Capture the menu once the browser has painted it.
  await page.waitForFunction(()=>{
    const d=document.querySelector('dialog.down[open]');
    return !d||getComputedStyle(d).opacity==='1';
  });
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await page.screenshot({path:join(shots,name+'.png')});
};
/** A file somebody takes away, as the browser would put it down. */
const taken=async(page,go)=>{const [d]=await Promise.all([page.waitForEvent('download'),go()]); const to=join(scratch,`${Date.now()}-${Math.random().toString(36).slice(2)}`); await d.saveAs(to); return {name:d.suggestedFilename(),bytes:readFileSync(to)};};

const jobs=[]; const check=(name,job)=>{if(name.includes(only))jobs.push({name,job});};

// ---- the first time ----
check('reading needs no graphics, even if asking to watch later fails',async g=>{
  const {ctx,open}=await person(g,{init:()=>{
    const context=HTMLCanvasElement.prototype.getContext;
    globalThis.tries=0;
    HTMLCanvasElement.prototype.getContext=function(t,...args){
      if(t.includes('webgl')){globalThis.tries++;return null;}
      return context.call(this,t,...args);
    };
  }});
  const page=await open(READ);
  await begin(page);
  await page.keyboard.press('6');
  await page.waitForFunction(()=>everett.frame.view.key==='nell/bell');
  await kept(page);
  const was=await how(page);
  assert.deepEqual(await page.evaluate(()=>[tries,everett.stage,!!everett.shop]),[0,null,false]);
  await down(page,'settings');
  await page.getByRole('radio',{name:'Watch it',exact:true}).click();
  await page.getByRole('button',{name:'Try drawing it again'}).waitFor();
  assert.match(await text(page,'.down-page'),/This browser could not draw/);
  assert.deepEqual(await page.evaluate(()=>[tries,everett.stage,everett.settings.mode]),[1,null,'read']);
  await up(page);
  assert.deepEqual(await how(page),was);
  await page.reload();
  await back(page);
  assert.deepEqual(await page.evaluate(()=>[tries,everett.stage]),[0,null]);
  await press(page,'Watch it instead of reading it');
  await page.waitForFunction(()=>!document.querySelector('#door'));
  await asked(page);
  assert.deepEqual(await how(page),was);
  assert.deepEqual(await page.evaluate(()=>[tries,everett.stage,everett.drawn]),[1,null,false]);
  await page.locator('.read-acts [data-id=sail]').click();
  await page.locator('.read-acts .strike').click();
  await page.waitForFunction(()=>everett.frame.view.key==='kit/breath');
  await ctx.close();
});
check('watching a saved reading opens the very same question',async g=>{
  const {ctx,open}=await person(g), page=await open(READ);
  await begin(page);
  await page.keyboard.press('6');
  await page.waitForFunction(()=>everett.frame.view.key==='nell/bell');
  await kept(page); const was=await how(page);
  await page.reload(); await back(page);
  assert.equal(await page.evaluate(()=>everett.stage),null);
  await press(page,'Watch it instead of reading it');
  await page.waitForFunction(()=>!document.querySelector('#door'));
  await asked(page);
  assert.deepEqual(await how(page),was);
  assert.deepEqual(await page.evaluate(()=>[everett.drawn,everett.input.off]),[true,false]);
  await pin(page,'sail').waitFor();
  await ctx.close();
});
const door=async page=>{
  await page.waitForSelector('#door .yes'); assert.equal(await text(page,'#door h1'),'EVERETT'); assert.deepEqual(await page.locator('#door button').allInnerTexts(),['Begin the evening','Read it instead of watching it']);
  assert.equal((await text(page,'#door')).replace(/\s+/g,' ').trim(),'EVERETT Begin the evening Read it instead of watching it','nothing else is said'); assert.deepEqual(await page.evaluate(()=>at.small('#door')),[]);
};
const pin=(page,id)=>page.locator(`.handles [data-id="${id}"]`), rings=page=>page.waitForFunction(()=>everett.captions.history.some(h=>/^The bell\./.test(h.text)),null,{timeout:PATIENCE});
/** What is out of sight is turned to first and taken the second time, so whoever wants something asks until they have it. */
const until=async(page,go,done)=>{for(let i=0;i<12&&!await page.evaluate(done);i++){await go(); await page.waitForFunction(done,null,{timeout:1500}).catch(()=>{});} await page.waitForFunction(done); await asked(page);};
const bell=()=>everett.frame.view.key==='nell/bell', hold=()=>!!document.querySelector('.grip .strike');
check('first visit to first bell, by mouse, and the sound comes on with the first press',async g=>{
  const {ctx,open}=await person(g,{size:[800,480]}), page=await open('','',true); await door(page); await picture(page,'door-wide'); assert.equal(await page.evaluate(()=>everett.sound.ready),false,'silent until somebody touches it');
  await begin(page); assert.equal((await how(page)).key,'nell/look'); assert.equal(await page.evaluate(()=>everett.sound.ready),true); await picture(page,'first-question');
  const click=id=>async()=>{if(await pin(page,id).count())await pin(page,id).click({force:true});}; await until(page,click('cord'),bell); await until(page,click('sail'),hold); await page.locator('.grip .strike').click({force:true}); await rings(page); await ctx.close();
});
check('first visit to first bell, by touch',async g=>{
  const {ctx,open}=await person(g,{hasTouch:true,isMobile:true}), page=await open(); await door(page); await picture(page,'door'); await page.locator('#door .yes').tap(); await page.waitForFunction(()=>!document.querySelector('#door')); await asked(page); assert.equal((await how(page)).key,'nell/look');
  const tap=id=>async()=>{if(await pin(page,id).count())await pin(page,id).tap({force:true});}; await until(page,tap('cord'),bell); await until(page,tap('sail'),hold); await page.locator('.grip .strike').tap({force:true}); await rings(page); await ctx.close();
});
check('first visit to first bell, by keyboard alone',async g=>{
  const {ctx,open}=await person(g), page=await open(); await door(page); await page.keyboard.press('Tab'); assert.equal(await focus(page),'Begin the evening'); await page.keyboard.press('Enter'); await page.waitForFunction(()=>!document.querySelector('#door')); await asked(page);
  const to=async id=>{await pin(page,id).waitFor(); for(let i=0;i<40;i++){if(await focus(page)===id)return; await page.keyboard.press('Tab');} throw Error('Tab never got to '+id);};
  await to('cord'); await until(page,()=>page.keyboard.press('Enter'),bell); await to('sail'); await until(page,()=>page.keyboard.press('Enter'),hold); assert.equal(await focus(page),'sail!'); await page.keyboard.press(' '); await rings(page); await ctx.close();
});
check('reading it instead, from the door to the first bell and back again',async g=>{
  const {ctx,open}=await person(g), page=await open(); await door(page); await press(page,'Read it instead of watching it'); await page.waitForFunction(()=>!document.querySelector('#door')); await asked(page); assert.equal(await page.evaluate(()=>everett.drawn),false); assert.match(await text(page,'.read-page'),/The wheelhouse of the Soonest/);
  assert.equal(await page.evaluate(()=>document.activeElement.className),'read','reading starts at the top of the page'); await page.keyboard.press('6'); await page.waitForFunction(()=>everett.frame.view.key==='nell/bell'); await page.locator('.read-acts [data-id=sail]').click(); await page.locator('.read-acts .strike').click(); await page.waitForFunction(()=>/The bell\./.test(document.querySelector('.read-page').innerText));
  await kept(page); const was=await how(page); await page.reload(); await back(page); assert.equal(await page.evaluate(()=>everett.settings.mode),'read','it is remembered'); assert.ok(await page.getByRole('button',{name:'Watch it instead of reading it'}).isVisible()); await picture(page,'back-reading'); await goOn(page); assert.deepEqual(await how(page),was); await ctx.close();
});

check('Pim can give the hammer back while the note is still moving',async g=>{
  const {ctx,open}=await person(g,{hasTouch:true}), page=await open('&read&from=gus1&until=gus1/tuner');
  await asked(page);
  const was=await how(page), pim=page.getByRole('button',{name:/Give Pim the hammer/});
  assert.equal(was.key,'gus1/tuner');
  for(const touch of [true,false]){
    if(touch)await pim.tap(); else await page.keyboard.press('Enter');
    await page.locator('.r-grip .pitch').filter({hasText:'sharp'}).waitFor();
    if(touch)await page.getByRole('button',{name:'Not yet'}).tap(); else await page.keyboard.press('Escape');
    assert.equal(await focus(page),'pim');
    assert.deepEqual(await how(page),was);
  }
  // Left to herself, she gets there without any need to time a key press.
  await pim.tap();
  await page.locator('.read-acts [data-id=left]').waitFor();
  assert.equal((await how(page)).key,'gus1/left');
  assert.match(await text(page,'.read-page'),/One note\. It stands up straight\./);
  await ctx.close();
});

// ---- and the next ----
check('reload in the middle of a scene, of a crossing, and between two people',async g=>{
  const {ctx,open}=await person(g), page=await open(READ); await begin(page); const seen=[];
  for(const [stop,said] of [['nell/look#2',/^Nell, on the ferry\.\n+Friday, October 14, 6:09 pm\. You .+\.\n/],['ruth/gate',/^Ruth, at the wheel of the bus\.\n+Friday, October 14, 6:\d\d pm\. You .+\.\n/],['under/drift',/^Under the river, between one person and the next\.\n/]]){
    await live(page,stop); await kept(page); const was=await how(page); await page.reload(); await back(page); assert.equal(await focus(page),'Go on','going on is the first thing there is'); assert.match(await text(page,'.door-words'),said);
    // There is nothing to ask about an evening that is not over.
    const over=stop==='under/drift', mystery=page.getByRole('button',{name:'A saved mystery'}); if(over)await mystery.waitFor(); assert.deepEqual(await page.locator('#door button').allInnerTexts(),['Go on','The first evening again',...(over?['A saved mystery']:[]),'Watch it instead of reading it']);
    if(over){await mystery.click(); await page.waitForFunction(()=>!document.querySelector('#door')&&everett.frame.desk&&!everett.busy); assert.equal(await page.evaluate(()=>everett.frame.view.key),'bench/table'); await kept(page); await page.reload(); await back(page);} await goOn(page); assert.deepEqual(await how(page),was); seen.push(was.key);
  }
  await ctx.close(); return seen.join(', ');
});
check('reload with the boats under way, in the picture',async g=>{
  const {ctx,open}=await person(g), page=await open(READ); await begin(page); await live(page,'ruth/gate'); await kept(page); const was=await how(page); await page.goto(`${base}?tier=low&silent&rush=12`); await back(page); await picture(page,'back'); const far=()=>page.evaluate(()=>[everett.set.bodies.ferry.group.position.x,everett.pulse.now]), [there,then]=await far(); await page.waitForTimeout(600); assert.equal((await far())[0],there,'nothing moves while the door is shut');
  await goOn(page); assert.deepEqual(await how(page),was); assert.equal(await page.evaluate(()=>everett.drawn),true); const [now,on]=await far(); assert.ok(Math.abs(now-there)<2+1.4*(on-then),`and it is still about where it was, ${(now-there).toFixed(1)} m on after ${(on-then).toFixed(0)} s`); await ctx.close();
});
check('leave while something is being told, and it is told again',async g=>{
  const {ctx,open}=await person(g), page=await open(); await begin(page); await page.evaluate(()=>{everett.rush=1; void everett.submit(everett.frame.view.acts.find(a=>a.id==='dell'));}); await page.waitForFunction(()=>everett.captions.history.some(h=>/wear a hole/.test(h.text))); await kept(page); const was=await how(page);
  await page.reload(); await back(page); await page.locator('#door .yes').click(); await asked(page); assert.deepEqual(await how(page),was); assert.deepEqual(await page.evaluate(()=>everett.captions.history.filter(h=>h.kind==='say').map(h=>h.text.slice(0,18))),['You’ll wear a hole','I’m not tapping. I','To what?','The 6:20. We’re al','I’m only going for'].map(s=>s.slice(0,18)));
  await kept(page); assert.deepEqual(await page.evaluate(()=>{dispatchEvent(new Event('pagehide')); return Object.keys(localStorage).filter(k=>/midway/.test(k));}),[],'and only once'); await ctx.close();
});

// ---- put down ----
check('Escape at the bell cancels before the pull and pauses after it',async g=>{
  // Stop the display clock so even a slow browser can deliver the two keys
  // before the bell finishes. Move the camera with the ordinary number key.
  const {ctx,open}=await person(g), page=await open('&hand&do=cord');
  await page.waitForFunction(()=>globalThis.everett?.frame);
  assert.equal(await page.evaluate(()=>everett.drawn),true);
  const step=()=>page.evaluate(async()=>{
    everett.rush=1;
    for(let i=0;i<30;i++){everett.step(1/30,false); if(i%6===0)await new Promise(r=>setTimeout(r,0));}
  });
  // The shop finishes the figures and the boat on its own worker clock.
  await asked(page);
  const was=await how(page); assert.equal(was.key,'nell/bell');
  const take=async()=>{
    const key=await pin(page,'sail').getAttribute('aria-keyshortcuts');
    for(let i=0;i<8&&!await page.evaluate(hold);i++){await step(); await page.keyboard.press(key);}
    assert.equal(await focus(page),'sail!');
  };
  await take(); await page.keyboard.press('Escape');
  assert.equal(await focus(page),'sail'); assert.equal(await page.evaluate(()=>everett.down),false);
  await take(); await page.keyboard.press('Space'); await page.keyboard.press('Escape');
  assert.equal(await focus(page),'Carry on'); assert.equal(await page.evaluate(()=>everett.down),true);
  await up(page); assert.equal(await focus(page),'sail!');
  assert.equal(await page.locator('.grip .strike.going').count(),1);
  assert.deepEqual(await how(page),was);
  await ctx.close();
});
check('Escape and Back go one step out, and the focus goes back to where it was',async g=>{
  const {ctx,open}=await person(g), page=await open(); await begin(page); await pin(page,'chart').focus(); const frames=()=>page.evaluate(()=>everett.frames), isOpen=()=>page.evaluate(()=>document.querySelector('dialog.down').open), place=()=>page.evaluate(()=>document.querySelector('dialog.down').dataset.at);
  const closed=async()=>{await page.waitForFunction(()=>!everett.down); assert.equal(await isOpen(),false); assert.equal(await focus(page),'chart'); assert.equal(await page.evaluate(()=>everett.down),false); const n=await frames(); await page.waitForFunction(n=>everett.frames>n+1,n);};
  await page.keyboard.press('Escape'); assert.equal(await isOpen(),true); assert.equal(await focus(page),'Carry on','carry on comes first'); const n=await frames(); await page.waitForTimeout(500); assert.equal(await frames(),n,'the town has stopped'); await picture(page,'down');
  // Round and round with Tab, and never out into the town behind it.
  const round=[]; for(let i=0;i<8;i++){await page.keyboard.press('Tab'); round.push(await page.evaluate(()=>{const e=document.activeElement; return e===document.body?'(browser)':!e.closest('dialog.down')?'OUTSIDE '+e.className:e.dataset.go??(e.className||'').split(' ')[0];}));} assert.deepEqual(round.filter(x=>x!=='(browser)'&&x!=='down').slice(0,6),['down-said','settings','histories','keepsakes','town','yes']);
  await page.locator('[data-go=histories]').click(); assert.equal(await focus(page),'Other histories'); await page.keyboard.press('Escape'); assert.equal(await place(),''); assert.equal(await focus(page),'histories'); await page.keyboard.press('Escape'); await closed();
  for(let i=0;i<4;i++){await page.keyboard.press('Escape'); await page.locator('[data-go=settings]').click(); await page.keyboard.press('Escape'); assert.equal(await isOpen(),true,'time '+i); await page.keyboard.press('Escape'); assert.equal(await isOpen(),false,'time '+i); await page.waitForFunction(()=>!everett.down);} await closed();
  await page.keyboard.press('Escape'); await page.locator('[data-go=settings]').click(); await page.goBack(); await page.waitForFunction(()=>document.querySelector('dialog.down').dataset.at===''); assert.equal(await isOpen(),true); await page.goBack(); await page.waitForFunction(()=>!document.querySelector('dialog.down').open); await closed(); await page.goForward().catch(()=>{}); await page.waitForTimeout(200); assert.equal(await isOpen(),false,'forward opens nothing');
  await page.locator('.corner').click(); await press(page,'Carry on'); assert.equal(await isOpen(),false); await page.waitForFunction(()=>!everett.down); assert.equal(await page.evaluate(()=>document.activeElement.className),'corner'); await page.waitForTimeout(200); assert.equal(await page.evaluate(()=>history.state),null,'and Back leaves the page again'); await ctx.close();
});
check('every setting takes hold at once and survives a reload',async g=>{
  const {ctx,open}=await person(g), page=await open(); await begin(page); await down(page,'settings');
  const pick=(group,say)=>page.locator('fieldset.set',{hasText:group}).locator('label',{hasText:new RegExp(`^${say}$`)}).click(), flip=say=>page.locator('label.set',{hasText:say}).click(), slide=(say,v)=>page.locator('.dial',{hasText:say}).locator('input').fill(String(v));
  await slide('Size of the words',1.4); await pick('Each line stays','Until I say'); for(const s of ['Captions for what people say','Captions for sounds','Describe what there is to see','Stronger contrast','Look at whoever is talking','Up and down the other way around'])await flip(s); await slide('Everything',.35); await slide('Music',.2); await slide('How fast you turn',1.7); await pick('Movement','Keep still'); await pick('Detail','Medium');
  const want={sound:.35,music:.2,speech:false,sounds:false,describe:true,pace:0,text:1.4,motion:'still',turn:false,look:1.7,invert:true,tier:'medium',contrast:true,mode:'stage'}, worn=()=>page.evaluate(()=>{const e=everett,r=document.documentElement; return [getComputedStyle(r).getPropertyValue('--text'),r.classList.contains('contrast'),r.classList.contains('still'),e.captions.waits,e.captions.speech,e.captions.sounds,e.captions.describe,e.performer.c.turns,e.input.speed,e.input.invert,e.eye.still];});
  assert.deepEqual(await page.evaluate(()=>everett.settings),want); const on=['1.4',true,true,true,false,false,true,false,1.7,true,true]; assert.deepEqual(await worn(),on); assert.equal(await page.evaluate(()=>everett.stage.tier),'medium'); await picture(page,'settings-changed');
  await up(page); await page.reload(); await page.waitForSelector('#door .yes'); assert.deepEqual(await page.evaluate(()=>everett.settings),want); assert.deepEqual(await worn(),on); await page.goto(`${base}?tier=low&silent&read`); await begin(page); await down(page,'settings');
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.set input')].map(i=>i.type==='range'?i.value:i.checked?(i.type==='radio'?i.value:'on'):i.type==='radio'?null:'off').filter(x=>x!==null)),['read','1.4','0','off','off','on','on','0.35','0.2','off','1.7','on','still','medium']);
  // Asking for words in the address is not a change of heart. And what the old key held is still read, once.
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage['everett / settings']).mode),'stage'); await page.evaluate(()=>{localStorage.removeItem('everett / settings'); localStorage.setItem('everett.settings',JSON.stringify({text:1.2,invert:true}));}); await page.reload(); await page.waitForSelector('#door .yes'); assert.deepEqual(await page.evaluate(()=>[everett.settings.text,everett.settings.invert]),[1.2,true]); await ctx.close();
});
check('a line that waits really waits: for a tap, a key or its button',async g=>{
  const {ctx,open}=await person(g,{init:()=>{if(!localStorage['everett / settings'])localStorage['everett / settings']=JSON.stringify({pace:0,describe:true});}}), page=await open(); await page.locator('#door .yes').click(); const next=page.locator('.cap-next'), said=()=>page.evaluate(()=>everett.captions.history.length);
  const ways=[()=>next.click(),()=>page.mouse.click(180,250),()=>page.keyboard.press('Enter'),()=>page.keyboard.press(' ')]; let n=0; for(let i=0;i<4;i++){await next.waitFor(); const was=await said(); if(i<2){await page.waitForTimeout(1200); assert.equal(await said(),was,'nothing went on by itself'); if(!i)await picture(page,'waits');} await ways[i%4](); n++; const more=await page.waitForFunction(was=>at.asked()?'asked':everett.captions.history.length>was?'more':'',was).then(h=>h.jsonValue()); if(more==='asked')break;}
  assert.ok(n>=3,'there were lines to wait for'); await ctx.close(); return `${n} lines`;
});
check('narrow, with the words twice as large',async g=>{
  const {ctx,open}=await person(g,{size:[320,568],hasTouch:true,isMobile:true}), page=await open('&read'), bad=[]; const look=async(name,root)=>{const s=await page.evaluate(r=>[at.small(r),at.wide(r)],root); if(s[0].length||s[1].length)bad.push([name,...s]); await picture(page,'big-'+name);};
  await page.waitForSelector('#door .yes'); await page.evaluate(()=>{everett.settings.text=2; everett.wear();}); await look('door','#door'); assert.ok(await page.evaluate(()=>{const r=document.querySelector('#door .yes').getBoundingClientRect(); return r.top>=0&&r.bottom<=innerHeight;}),'the one button can be seen'); await begin(page); await live(page,'ruth/go'); await down(page); await look('down','dialog.down');
  for(const p of ['settings','histories','keepsakes','town']){await page.locator(`[data-go=${p}]`).click(); await page.waitForTimeout(250); await look(p,'dialog.down'); if(p==='town'){await press(page,/^Keep a copy/); await look('naming','dialog.down'); await press(page,'Never mind'); await press(page,/^Start a new town/); await look('twice','dialog.down');await press(page,'Stay here');} await page.keyboard.press('Escape');}
  await up(page); await kept(page); await page.reload(); await back(page); await look('back','#door'); for(const e of await page.locator('#door button').all()){await e.scrollIntoViewIfNeeded(); assert.ok(await e.isVisible());} assert.deepEqual(bad,[]); await ctx.close();
});
check('keep still, and colors chosen by the machine',async g=>{
  const {ctx,open}=await person(g,{reducedMotion:'reduce',forcedColors:'active'}), page=await open(); await door(page); await picture(page,'forced-door'); await begin(page); assert.equal(await page.evaluate(()=>everett.still&&document.documentElement.classList.contains('still')),true);
  await page.evaluate(()=>{everett.settings.mode='read'; everett.wear();}); await live(page,'ruth/gate'); await page.evaluate(()=>{everett.settings.mode='stage'; everett.wear();}); await down(page,'keepsakes'); await page.waitForSelector('.things canvas.there'); const see=()=>page.evaluate(()=>[...document.querySelectorAll('.things canvas')].map(c=>c.toDataURL().length+c.toDataURL().slice(-400)).join()), was=await see(); await page.waitForTimeout(700); assert.equal(await see(),was,'nothing turns'); await picture(page,'forced-keepsakes');
  await page.keyboard.press('Escape'); await page.locator('[data-go=settings]').click(); const marks=await page.evaluate(()=>[...document.querySelectorAll('.set input:is([type=radio],[type=checkbox])')].map(i=>{const r=i.getBoundingClientRect(); return r.width>=18&&getComputedStyle(i).opacity==='1';})); assert.ok(marks.length&&marks.every(Boolean),'every switch shows a mark of its own'); await picture(page,'forced-settings');
  const edge=await page.evaluate(()=>getComputedStyle(document.querySelector('.down-head .yes')).borderTopWidth); assert.equal(edge,'2px'); await ctx.close();
});

// ---- other histories, things and towns ----
check('other histories: go, name, come back, let one go and put it back',async g=>{
  const {ctx,open}=await person(g), page=await open(READ); await begin(page); await live(page,'gus1/lock'); const was=await how(page), rows=()=>page.evaluate(()=>[...document.querySelectorAll('.histories > li')].map(l=>[l.querySelector('h3').textContent,l.classList.contains('here')])), acts=()=>page.locator('.histories > li').last().getByRole('button').allInnerTexts();
  await down(page,'histories'); await page.waitForSelector('.histories li p'); assert.deepEqual(await rows(),[['The first one',true]]); await press(page,'The first evening again'); await page.waitForFunction(()=>everett.frame.length===0); await asked(page); assert.equal((await how(page)).key,'nell/look');
  await page.evaluate(()=>everett.submit(everett.frame.view.acts.find(a=>a.id==='cord'))); await page.evaluate(()=>everett.submit(everett.frame.view.acts.find(a=>a.id==='wait'))); await live(page,2); await down(page,'histories'); await page.waitForFunction(()=>document.querySelectorAll('.histories .small').length>1); await picture(page,'histories'); const said=await text(page,'.histories > li:last-child');
  assert.deepEqual(await rows(),[['The first one',false],['Nell held the boat',true]]); assert.match(said,/In the first one, Nell rang off\./); assert.ok(!/\b[ab]\d*:|undefined|#/.test(said)); assert.deepEqual(await acts(),['Name it'],'the one you are in cannot be let go of');
  await page.getByRole('button',{name:/^Name it: Nell/}).click(); await page.keyboard.type('The long wait'); await page.keyboard.press('Enter'); await page.waitForFunction(()=>[...document.querySelectorAll('.histories h3')].some(h=>h.textContent==='The long wait')); const other=await how(page);
  await page.getByRole('button',{name:'Go there: The first one'}).click(); await page.waitForFunction(k=>everett.frame.view.key===k,was.key); await asked(page); assert.deepEqual(await how(page),was,'the first one is as it was'); await down(page,'histories'); await page.waitForFunction(()=>document.querySelectorAll('.histories .let').length===1);
  await page.locator('.histories .let').click(); assert.match(await text(page,'.histories > li:last-child'),/Let go of\. Put it back/); await press(page,'Put it back'); assert.deepEqual(await acts(),['Go there','Name it','Let it go']); await page.getByRole('button',{name:'Go there: The long wait'}).click(); await page.waitForFunction(k=>everett.frame.view.key===k,other.key); await asked(page); assert.deepEqual(await how(page),other);
  await down(page,'histories'); await page.getByRole('button',{name:'Go there: The first one'}).click(); await page.waitForFunction(k=>everett.frame.view.key===k,was.key); await down(page,'histories'); await page.locator('.histories .let').click(); await up(page); await page.waitForTimeout(150); await kept(page); await page.reload(); await goOn(page); await down(page,'histories'); await page.waitForSelector('.histories li p'); assert.deepEqual(await rows(),[['The first one',true]]); await up(page); assert.deepEqual(await how(page),was); await ctx.close();
});
check('keepsakes are the ones there are, turning in the light',async g=>{
  const {ctx,open}=await person(g), page=await open(READ); await begin(page); await down(page,'keepsakes'); await page.waitForFunction(()=>/Nothing has changed hands yet|Kit/.test(document.querySelector('.down-page').textContent)); await up(page); await live(page,'ruth/gate'); await kept(page);
  await page.goto(`${base}?tier=low&silent&rush=12`); await goOn(page); await down(page,'keepsakes'); await page.waitForSelector('.things canvas.there'); const n=await page.locator('.things > li').count(); await page.waitForFunction(n=>document.querySelectorAll('.things canvas.there').length===n,n); const see=()=>page.evaluate(()=>[...document.querySelectorAll('.things canvas')].map(c=>c.toDataURL())), was=await see(); await picture(page,'keepsakes');
  await page.waitForTimeout(1200); const now=await see(); assert.ok(now.some((x,i)=>x!==was[i]),'they turn'); const said=await text(page,'.things'); assert.match(said,/The brass token\n+Kit\./); assert.ok(!/\d+ of \d+|%|undefined|p:\d/.test(said)); await ctx.close(); return `${n} things`;
});
check('a new town, and the one before it is still there',async g=>{
  const {ctx,open}=await person(g), page=await open(READ); await begin(page); await live(page,12); const first=await how(page); await down(page,'town'); await page.waitForSelector('.entry'); await picture(page,'town'); await press(page,/^Start a new town/); assert.match(await text(page,'.twice'),/will be the one before/); await press(page,'Start it'); await page.waitForFunction(()=>everett.frame.length===0); await asked(page); await live(page,3); await kept(page);
  const second=await how(page); assert.notEqual(second.digest,first.digest); await page.reload(); await back(page); assert.ok((await page.locator('#door button').allInnerTexts()).some(t=>/^The town before this one\s+[A-Z].+October 14, 6:\d\d pm\.$/s.test(t))); await press(page,/^The town before this one/); await page.waitForFunction(()=>!document.querySelector('#door')); await asked(page); assert.deepEqual(await how(page),first);
  // And there and back again, as often as somebody likes.
  await kept(page); await down(page,'town'); await page.getByRole('button',{name:'Go there: The town before this one'}).click(); await page.waitForFunction(d=>everett.frame.length===d,second.length); assert.deepEqual(await how(page),second); await kept(page); const list=await kept(page); assert.deepEqual(list.map(e=>[e.slot,e.good]).sort(),[['auto',true],['before',true]]); await ctx.close();
});
check('site paths keep their own town, work offline and exchange a real save', async g=>{
  const {ctx,open}=await person(g,{acceptDownloads:true});
  const seen=new Set(), foreign=[];
  ctx.on('request',r=>{
    if(!/^https?:/.test(r.url()))return;
    if(!r.url().startsWith(base))foreign.push(r.url());
    seen.add(new URL(r.url()).pathname);
  });
  const ready=async(page,path)=>{
    const version=await page.evaluate(async ({scope,limit})=>{
      const end=performance.now()+limit;
      let active;
      while(!active){
        const r=await navigator.serviceWorker.getRegistration(scope);
        if(r?.scope===scope && r.active?.state==='activated')active=r.active;
        else if(performance.now()>=end)throw Error('No active worker under '+scope);
        else await new Promise(r=>setTimeout(r,200));
      }
      const c=new MessageChannel();
      return new Promise(resolve=>{
        c.port1.onmessage=e=>resolve(e.data);
        active.postMessage('everett check',[c.port2]);
      });
    },{scope:base+path,limit:3*PATIENCE});
    assert.ok(version);
    assert.equal(version,await page.locator('meta[name=everett]').getAttribute('content'));
    assert.ok([...seen].some(p=>p.startsWith('/'+path+'assets/host-')),path+'game worker');
    return version;
  };
  const root=await open(READ);
  await begin(root);
  await root.keyboard.press('6');
  await root.waitForFunction(()=>everett.frame.view.key==='nell/bell');
  await kept(root);
  const before=await how(root), version=await ready(root,'');
  await down(root,'town');
  const save=await taken(root,()=>press(root,/^Take it with you/));
  await root.close();

  const sub=await open(READ,'everett');
  assert.equal(new URL(sub.url()).pathname,'/everett/');
  assert.ok(new URL(sub.url()).searchParams.has('read'));
  await begin(sub);
  assert.equal((await how(sub)).length,0,'a new game under its own prefix');
  assert.equal(await ready(sub,'everett/'),version);
  await live(sub,2); await kept(sub); const other=await how(sub);
  await down(sub,'settings'); await sub.goBack();
  await sub.waitForFunction(()=>document.querySelector('dialog.down[open]')?.dataset.at==='');
  await sub.goBack(); await asked(sub);
  assert.deepEqual(await how(sub),other);
  await down(sub,'town');
  await sub.locator('input[type=file]').setInputFiles({name:save.name,mimeType:'application/octet-stream',buffer:save.bytes});
  await sub.locator('.twice').getByRole('button',{name:'Go there'}).click();
  await sub.waitForFunction(n=>everett.frame.length===n,before.length);
  await asked(sub); assert.deepEqual(await how(sub),before);
  await sub.locator('.read-acts [data-id=sail]').click();
  await sub.locator('.read-acts .strike').click();
  await sub.waitForFunction(()=>everett.frame.view.key==='kit/breath');
  await kept(sub); const after=await how(sub);
  await ctx.setOffline(true);
  await sub.reload(); await goOn(sub);
  assert.deepEqual(await how(sub),after);
  await sub.goto(base+'everett/?seed=1&read&silent&from=nell');
  await asked(sub); assert.equal((await how(sub)).key,'nell/look');
  await sub.goto(base+'everett/?read&silent'); await goOn(sub);
  assert.deepEqual(await how(sub),after,'a deep link did not overwrite the town');
  await sub.goto(base+'?read&silent'); await goOn(sub);
  assert.deepEqual(await how(sub),before,'root save is still independent');
  assert.deepEqual(foreign,[]);
  await ctx.close();
  return `${version} · ${save.bytes.length} bytes · ${before.key} to ${after.key}`;
});
check('take the town away in a file and bring it in somewhere else',async g=>{
  const one=await person(g,{acceptDownloads:true}), a=await one.open(READ); await begin(a); await live(a,'gus1/lock'); await a.evaluate(async()=>{await everett.leap(await everett.link.ask({k:'fork',at:4,from:'a'}));}); await live(a,6); const was=await how(a), all=await a.evaluate(()=>everett.link.ask({k:'histories'})); await down(a,'town'); const file=await taken(a,()=>press(a,/^Take it with you/)); assert.match(file.name,/^everett-[a-z]+-\d{4}-\d\d-\d\d\.everett$/); await a.waitForFunction(()=>/It is called everett-/.test(document.querySelector('.told').textContent)); await one.ctx.close();
  const two=await person(g), b=await two.open(READ); await begin(b); await live(b,2); await kept(b); const own=await how(b); await down(b,'town'); const pick=b.locator('input[type=file]');
  const spoilt=Buffer.from(file.bytes); spoilt[spoilt.length>>1]^=255; await pick.setInputFiles({name:'x.everett',mimeType:'application/octet-stream',buffer:spoilt}); await b.waitForFunction(()=>/nothing was brought in/.test(document.querySelector('.told').textContent)); await pick.setInputFiles({name:'x.txt',mimeType:'text/plain',buffer:Buffer.from('hello there')}); await b.waitForFunction(()=>/not a town saved from EVERETT/.test(document.querySelector('.told').textContent)); assert.deepEqual(await how(b),own);
  await pick.setInputFiles({name:file.name,mimeType:'application/octet-stream',buffer:file.bytes}); await b.waitForSelector('.twice'); await picture(b,'bring-in'); assert.match(await text(b,'.twice'),/The town you are in now will be the one before\./); assert.deepEqual(await how(b),own,'nothing has changed yet'); await b.locator('.twice').getByRole('button',{name:'Go there'}).click(); await b.waitForFunction(d=>everett.frame.length===d,was.length); await asked(b); assert.deepEqual(await how(b),was); assert.deepEqual(await b.evaluate(()=>everett.link.ask({k:'histories'})),all);
  await kept(b); await b.reload(); await goOn(b); assert.deepEqual(await how(b),was); await down(b,'town'); await b.getByRole('button',{name:'Go there: The town before this one'}).click(); await b.waitForFunction(d=>everett.frame.length===d,own.length); assert.deepEqual(await how(b),own,'and theirs is still there'); await two.ctx.close(); return `${(file.bytes.length/1024).toFixed(0)} KB`;
});
check('a copy with a name, let go of only after being asked twice',async g=>{
  const {ctx,open}=await person(g), page=await open(READ); await begin(page); await live(page,5); const was=await how(page); await down(page,'town'); const copies=()=>page.evaluate(()=>[...document.querySelectorAll('.copies h3')].map(h=>h.textContent));
  for(const name of ['before the storm','Before the storm']){await press(page,/^Keep a copy/); await page.keyboard.type(name); await page.keyboard.press('Enter'); await page.waitForFunction(n=>document.querySelectorAll('.copies h3').length===n&&/^Kept as/.test(document.querySelector('.told').textContent),name[0]==='b'?1:2);} assert.deepEqual((await copies()).sort(),['Before the storm','Before the storm 2']);
  await up(page); await live(page,9); await down(page,'town'); await page.waitForSelector('.copies li'); await page.getByRole('button',{name:'Let it go: Before the storm 2'}).click(); assert.match(await text(page,'.twice'),/cannot be put back/); await press(page,'Keep it'); assert.equal((await copies()).length,2); await page.getByRole('button',{name:'Let it go: Before the storm 2'}).click(); await page.locator('.twice').getByRole('button',{name:'Let it go'}).click(); await page.waitForFunction(()=>document.querySelectorAll('.copies li').length===1);
  await page.getByRole('button',{name:'Go there: Before the storm'}).click(); await page.waitForFunction(d=>everett.frame.length===d,was.length); assert.deepEqual(await how(page),was); await ctx.close();
});

// ---- when something is in the way ----
check('two tabs: the first one stops, says so, and can take the town back',async g=>{
  const {ctx,open}=await person(g), a=await open(READ); await begin(a); await live(a,3); await kept(a); const was=await how(a), b=await open(READ); await b.waitForSelector('#door.known .yes'); assert.match(await text(b,'.door-note'),/open in another tab/); assert.equal(await a.evaluate(()=>everett.down),false,'looking in does not stop anybody');
  await goOn(b); assert.deepEqual(await how(b),was); await a.waitForSelector('dialog.gone[open]'); assert.match(await text(a,'dialog.gone'),/open in another tab/); await a.bringToFront(); assert.equal(await focus(a),'Play here'); await picture(a,'elsewhere'); await a.keyboard.press('Escape'); assert.equal(await a.locator('dialog.gone[open]').count(),1,'it does not go away by itself'); await b.bringToFront(); await live(b,4); await kept(b); const on=await how(b);
  await a.bringToFront(); await press(a,'Play here','dialog.gone'); await a.waitForFunction(()=>!document.querySelector('dialog.gone[open]')); await asked(a); assert.deepEqual(await how(a),on,'and it is where the other tab left it'); await b.waitForSelector('dialog.gone[open]'); await live(a,1); await kept(a); const last=await how(a); await b.close(); await a.reload(); await goOn(a); assert.deepEqual(await how(a),last); await ctx.close();
});
/** Storage that throws, on the page and in every worker the page starts. */
const shut=()=>{
  const bad=()=>{throw new DOMException('The operation is insecure.','SecurityError');}; for(const k of ['localStorage','sessionStorage','indexedDB'])Object.defineProperty(globalThis,k,{get:bad,configurable:true});
};
check('a browser that keeps nothing says so, and lets the town be taken along',async g=>{
  const {ctx,open}=await person(g,{init:shut,acceptDownloads:true}), page=await open(READ,tampered('shut',`(${shut})();`)), asks=[]; page.on('dialog',d=>{asks.push(d.type()); void d.dismiss().catch(()=>{});}); await page.waitForSelector('#door .yes'); assert.equal(await text(page,'.door-note'),'This browser is not letting the game keep anything, so the town lasts only while this tab is open.'); await picture(page,'blocked'); await begin(page); await live(page,3); assert.equal(await page.locator('.notice').count(),0,'it was already said'); const was=await how(page);
  await page.close({runBeforeUnload:true}); await page.waitForTimeout(400); assert.deepEqual(asks,['beforeunload'],'closing it asks first'); await down(page,'town'); assert.match(await text(page,'.status'),/lasts only while this tab is open/); const file=await taken(page,()=>press(page,/^Take it with you/)); assert.ok(file.bytes.length>100);
  await press(page,/^Start a new town/); await press(page,'Start it'); await page.waitForFunction(()=>everett.frame.length===0); await live(page,1); await down(page,'town'); await page.waitForSelector('.copies li'); assert.match(await text(page,'.copies'),/only in this tab/); await page.getByRole('button',{name:'Go there: The town before this one'}).click(); await page.waitForFunction(d=>everett.frame.length===d,was.length); assert.deepEqual(await how(page),was,'even here nothing is gone'); assert.equal(await page.locator('.notice').count(),0,'and the list had said that it is only in this tab');
  await page.evaluate(()=>everett.submit(everett.frame.view.acts.find(a=>!a.off&&!a.meta))); await live(page,16); await page.waitForSelector('.notice'); assert.deepEqual(await page.locator('.notice button').allInnerTexts(),['Take it with you','All right']); await picture(page,'blocked-notice'); const two=await taken(page,()=>press(page,'Take it with you','.notice')); assert.ok(two.bytes.length>100); asks.length=0; await page.close({runBeforeUnload:true}); await new Promise(r=>setTimeout(r,300)); assert.deepEqual(asks,[],'once it has been taken along, nobody asks'); await ctx.close();
});
/** A disk that is full for as long as it is told to be. Chromium lets a small town onto a full disk, so tools/save-check.mjs fills a real one with a big town. */
const fills=()=>{let full=false; new BroadcastChannel('disk').onmessage=e=>{full=e.data;}; const put=IDBObjectStore.prototype.put; IDBObjectStore.prototype.put=function(...a){if(full)throw new DOMException('No room','QuotaExceededError'); return put.apply(this,a);};};
check('a full disk says so once, and goes on by itself when there is room',async g=>{
  const {ctx,open}=await person(g,{init:()=>{globalThis.disk=full=>new BroadcastChannel('disk').postMessage(full);}}), page=await open(READ,tampered('full',`(${fills})();`)); await begin(page); await live(page,3); await kept(page); const was=await how(page); await page.evaluate(()=>disk(true)); await page.waitForTimeout(50);
  await live(page,2); await page.waitForSelector('.notice'); assert.match(await text(page,'.notice'),/^There is no room left on this device, so the last safe copy was kept\./); await picture(page,'full'); await press(page,'All right','.notice'); await live(page,2); await page.waitForTimeout(150); assert.equal(await page.locator('.notice').count(),0,'said once'); const disk=await page.evaluate(()=>at.kept()); assert.equal(disk.find(e=>e.slot==='auto').held,true);
  await page.evaluate(()=>disk(false)); await page.waitForTimeout(50); await live(page,1); await kept(page); await page.waitForTimeout(60); const now=await how(page); await down(page); assert.match(await text(page,'[data-go=town]'),/Kept just now on this device/); assert.ok(now.length>was.length); await page.reload(); await goOn(page); assert.deepEqual(await how(page),now); await ctx.close();
});
check('a storage warning clears on recovery without stealing keyboard focus',async g=>{
  const {ctx,open}=await person(g,{init:()=>{globalThis.disk=full=>new BroadcastChannel('disk').postMessage(full);}});
  const page=await open(READ,tampered('room',`(${fills})();`));
  const space=async full=>{await page.evaluate(full=>disk(full),full); await page.waitForTimeout(50);};
  await begin(page); await live(page,2); await kept(page);
  for(const reading of [false,true]){
    await space(true); await live(page,1);
    assert.equal((await kept(page)).find(e=>e.slot==='auto').held,true);
    await page.locator('.notice').waitFor();
    assert.match(await text(page,'.notice'),/^There is no room/);
    await space(false);
    const saves=await page.evaluate(async reading=>{
      await at.live(1);
      if(reading)document.querySelector('.notice button').focus();
      return at.kept();
    },reading);
    assert.ok(!saves.find(e=>e.slot==='auto').held);
    if(reading){
      assert.match(await text(page,'.notice'),/^Kept /);
      assert.equal(await focus(page),'Take it with you');
      await press(page,'All right','.notice');
    }
    assert.equal(await page.locator('.notice').count(),0);
  }
  const now=await how(page); await page.reload(); await goOn(page); assert.deepEqual(await how(page),now);
  await ctx.close();
});
check('a damaged save is said out loud, and the one before it opens',async g=>{
  const {ctx,open}=await person(g), page=await open(READ); await begin(page); await live(page,4); await kept(page); await live(page,1); await kept(page); const was=await how(page);
  await page.evaluate(async()=>{const name=(await indexedDB.databases()).map(d=>d.name).find(n=>/^everett .*saves$/.test(n)), db=await new Promise((y,n)=>{const r=indexedDB.open(name); r.onsuccess=()=>y(r.result); r.onerror=()=>n(r.error);}), t=db.transaction('bodies','readwrite'), s=t.objectStore('bodies'), keys=await new Promise(y=>{s.getAllKeys().onsuccess=e=>y(e.target.result);}), last=keys.sort((a,b)=>Number(a)-Number(b)).at(-1), body=await new Promise(y=>{s.get(last).onsuccess=e=>y(e.target.result);}); const b=new Uint8Array(body.body??body); b[b.length>>1]^=255; s.put(body.body?{...body,body:b}:b,...(s.keyPath?[]:[last])); await new Promise(y=>{t.oncomplete=y;}); db.close();});
  page.expected=/./; await page.reload(); await goOn(page); const now=await how(page); assert.equal(now.length,was.length-1); assert.match(await text(page,'.notice'),/^The newest copy was damaged, so this is the one before it\./); await ctx.close();
});
check('the picture is lost, the words go on, and it can be drawn again',async g=>{
  const {ctx,open}=await person(g), page=await open(); page.expected=/context/i; await begin(page); await page.evaluate(()=>{const gl=everett.stage.renderer.getContext(); globalThis.lose=gl.getExtension('WEBGL_lose_context'); lose.loseContext();}); await page.waitForSelector('.notice'); assert.match(await text(page,'.notice'),/^The picture was lost, so the town goes on in words\./); await picture(page,'lost'); assert.equal(await page.evaluate(()=>everett.drawn),false);
  await live(page,2); const was=await how(page); assert.equal(await page.evaluate(()=>JSON.parse(localStorage['everett / settings']).mode),'stage','nobody asked for words'); await page.evaluate(()=>lose.restoreContext()); await page.waitForTimeout(300); await press(page,'Try drawing it again','.notice'); await page.waitForFunction(()=>everett.drawn); await asked(page); assert.deepEqual(await how(page),was); await kept(page);
  // And when it never comes back, the page is opened again, at the same question.
  await page.evaluate(()=>lose.loseContext()); await page.waitForSelector('.notice'); await Promise.all([page.waitForEvent('load'),press(page,'Try drawing it again','.notice')]); await goOn(page); assert.equal(await page.evaluate(()=>everett.drawn),true); assert.deepEqual(await how(page),was); await ctx.close();
});
check('a machine that cannot draw gets the words, and the offer to try again',async g=>{
  const {ctx,open}=await person(g,{init:()=>{const was=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)&&!sessionStorage.draws?null:was.call(this,t,...a);};}}), page=await (async()=>{const p=await ctx.newPage(); p.setDefaultTimeout(PATIENCE); p.on('pageerror',e=>g.push('PAGE ERROR '+e.message)); await p.goto(`${base}?tier=low&silent&rush=12`); return p;})();
  await page.waitForSelector('#door .yes'); assert.equal(await text(page,'.door-note'),'This browser could not draw the town, so it goes on in words.'); await picture(page,'cannot-draw'); await begin(page); await live(page,2); await kept(page); const was=await how(page); assert.equal(await page.evaluate(()=>JSON.parse(localStorage['everett / settings']).mode),'stage'); await down(page,'settings'); assert.match(await text(page,'.down-page'),/This browser could not draw the town/);
  await page.evaluate(()=>{sessionStorage.draws='1';}); await Promise.all([page.waitForEvent('load'),press(page,'Try drawing it again')]); await goOn(page); assert.equal(await page.evaluate(()=>everett.drawn),true,'the next time it could'); assert.deepEqual(await how(page),was); await ctx.close();
});
check('no connection, and then a newer version, taken at the door and only there',async g=>{
  const old=join(scratch,'old'), fresh=join(scratch,'new'); for(const d of [old,fresh])cpSync(site,d,{recursive:true}); writeFileSync(join(fresh,'index.html'),readFileSync(join(fresh,'index.html'),'utf8').replace('</head>','<meta name="newer" content="yes"></head>'));
  // Its story goes by another name as well, as it will whenever the scenes have been rewritten.
  const story=/CONTENT = '([^']+)'/.exec(readFileSync(join(repo,'src/content/index.ts'),'utf8'))[1]; let found=0; for(const f of readdirSync(join(fresh,'assets')).filter(f=>f.endsWith('.js'))){const p=join(fresh,'assets',f), s=readFileSync(p,'utf8'); if(s.includes(story)){found++; writeFileSync(p,s.replaceAll(story,story+'-and-later'));}} assert.ok(found); await precache(fresh); roots.set('/turn/',old);
  const {ctx,open}=await person(g), page=await open(READ,'turn/'), newer=()=>page.evaluate(()=>!!document.querySelector('meta[name=newer]')); await begin(page); await live(page,3); await kept(page); const was=await how(page); await page.waitForFunction(()=>navigator.serviceWorker.controller||navigator.serviceWorker.ready.then(r=>!!r.active)); await down(page,'town'); await page.waitForFunction(()=>[...document.querySelectorAll('.down-page > .small')].some(p=>!p.hidden&&/without a connection/.test(p.textContent)),null,{timeout:PATIENCE}); await up(page);
  page.expected=/ERR_INTERNET|Failed to|update/i; await ctx.setOffline(true); await page.reload(); await goOn(page); assert.deepEqual(await how(page),was,'without a connection'); await ctx.setOffline(false);
  // While somebody is playing the new one waits.
  roots.set('/turn/',fresh); await page.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.update())); await page.waitForFunction(()=>navigator.serviceWorker.getRegistration().then(r=>!!r.waiting)); await page.waitForTimeout(300); assert.equal(await newer(),false); await live(page,1); await kept(page); const later=await how(page);
  let loads=0; page.on('load',()=>{loads++;}); await page.reload(); for(let i=0;!await page.evaluate(()=>!!document.querySelector('meta[name=newer]')&&!!document.querySelector('#door .yes')).catch(()=>false);i++){assert.ok(i<400,'the newer one was never taken'); await page.waitForTimeout(250);} await page.waitForTimeout(700); assert.ok(loads<=3,`${loads} loads, and the one asked for here with one or two of the game’s own are all there may be`); await goOn(page); assert.equal(await newer(),true); assert.deepEqual(await how(page),later); assert.match(await text(page,'.notice'),/^The game has changed a little since then, so a few things may have turned out differently\./); await press(page,'All right','.notice');
  await live(page,1); await kept(page); const last=await how(page); await page.reload(); await goOn(page); assert.deepEqual(await how(page),last); assert.equal(await page.locator('.notice').count(),0,'said once'); await ctx.close();
});
check('an address that names a moment leaves everybody’s own town alone',async g=>{
  const {ctx,open}=await person(g), page=await open(READ); await begin(page); await live(page,4); await kept(page); const was=await how(page); await page.goto(`${base}?tier=low&silent&rush=12&read&seed=9&until=bell`); await page.waitForFunction(()=>globalThis.everett?.frame?.view.key==='nell/bell'); assert.equal(await page.locator('#door').count(),0,'nobody comes in by the door'); await live(page,3); await down(page); assert.match(await text(page,'[data-go=town]'),/only being looked at/); await page.goto(`${base}?tier=low&silent&rush=12&read`); await goOn(page); assert.deepEqual(await how(page),was); await ctx.close();
});

// ---- two at a time ----
let bad=0, ran=0; const lane=async()=>{for(let j;(j=jobs.shift());){const t=Date.now(), gripes=[]; ran++; try{const note=await j.job(gripes); assert.deepEqual([...gripes],[]); console.log(`ok    ${j.name}${note?' · '+note:''} (${((Date.now()-t)/1000).toFixed(1)} s)`);}catch(e){bad++; if(shots)for(const [i,p] of (gripes.pages??[]).entries())await p.screenshot({path:join(shots,`failed-${j.name.replace(/\W+/g,'-').slice(0,30)}-${i}.png`),timeout:5000}).catch(()=>{}); console.error(`FAIL  ${j.name}\n${String(e?.stack??e).split('\n').slice(0,14).join('\n')}${gripes.length?'\n'+gripes.slice(0,4).join('\n'):''}`);}}};
await Promise.all(Array.from({length: Number(flag('jobs')) || 2},lane)); await browser.close(); server.closeAllConnections(); server.close(); rmSync(scratch,{recursive:true,force:true});
console.log(`${ran-bad} of ${ran} in ${((Date.now()-began)/1000).toFixed(0)} s, Chromium${only?' (some)':''}. ${away.length?away.length+' requests to other hosts':'No requests to other hosts.'}${dropped?` ${dropped} page loads were dropped and asked for again.`:''}`);
process.exit(bad||!ran?1:0);
