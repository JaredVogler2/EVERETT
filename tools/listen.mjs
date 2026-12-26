#!/usr/bin/env node
// Listens on behalf of people who cannot. Drives listen.html in Chromium, has
// the game's own rig work every sound out offline, and then measures it: how
// loud, how bright, how long, how steady, whether it clicks, whether it comes
// round again. Leaves WAVs to play and spectrograms to look at.
//   node tools/listen.mjs                      everything (a few minutes) into dist/listen
//   node tools/listen.mjs --only bell,knock    some of it, by name
//   node tools/listen.mjs --kinds family,cues  cues family place beds themes mix live
//   node tools/listen.mjs --out /tmp/x --secs 30
import {deflateSync} from 'node:zlib';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import * as M from '../src/audio/measure.ts';
import {KIN} from '../src/audio/kin.ts';
import {nth} from '../src/audio/beats.ts';
import {high} from '../src/audio/dsp.ts';
const {fft}=M;

// ---- pictures ---------------------------------------------------------------
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
const crc=b=>{let c=0xffffffff;for(const v of b)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
const chunk=(type,data)=>{const b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length,0);b.write(type,4,'latin1');data.copy(b,8);b.writeUInt32BE(crc(b.subarray(4,8+data.length)),8+data.length);return b;};
export function png(w,h,rgb){
  const head=Buffer.alloc(13);head.writeUInt32BE(w,0);head.writeUInt32BE(h,4);head[8]=8;head[9]=2;
  const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)Buffer.from(rgb.buffer,rgb.byteOffset+y*w*3,w*3).copy(raw,y*(w*3+1)+1);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw,{level:6})),chunk('IEND',Buffer.alloc(0))]);
}
// A 4x6 face, enough for names and numbers.
const FACE='0:69996 1:26227 2:69248F 3:E1611E 4:99F111 5:F8E11E 6:68E996 7:F12244 8:696996 9:699716 A:69F999 B:E9E99E C:698896 D:E9999E E:F8E88F F:F8E888 G:698B97 H:99F999 I:E4444E J:711196 K:9ACA99 L:88888F M:9FF999 N:9DDBB9 O:699996 P:E99E88 Q:6999B7 R:E99EA9 S:78611E T:E44444 U:999996 V:999966 W:999FF9 X:996699 Y:AAA444 Z:F1248F .:000004 ,:000048 -:000E00 +:004E40 /:112448 (:248842 ):421124 %:912489 =:00F0F0 _:00000F ::040040 ?:69241';
const glyph=new Map([[' ',[0,0,0,0,0,0]]]);for(const s of FACE.split(' ')){const k=s[0],v=s.slice(2).padEnd(6,'0');glyph.set(k,[...v].map(c=>parseInt(c,16)));}glyph.set('1',[2,6,2,2,2,7]);glyph.set('0',[6,9,11,13,9,6]);glyph.set('?',[6,9,2,4,0,4]);
export class Sheet{
  constructor(w,h,c=0x14161a){this.w=w;this.h=h;this.px=new Uint8Array(w*h*3);this.rect(0,0,w,h,c);}
  dot(x,y,c){if(x<0||y<0||x>=this.w||y>=this.h)return;const i=(y*this.w+x)*3;this.px[i]=c>>16;this.px[i+1]=c>>8&255;this.px[i+2]=c&255;}
  rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.dot(i,j,c);}
  text(x,y,s,c=0xd8d2c4,k=1){for(const ch of String(s).toUpperCase()){const g=glyph.get(ch)??glyph.get('?');for(let r=0;r<6;r++)for(let b=0;b<4;b++)if(g[r]>>(3-b)&1)this.rect(x+b*k,y+r*k,k,k,c);x+=5*k;}return x;}
  save(path){writeFileSync(path,png(this.w,this.h,this.px));}
}
const RAMP=[[0,[13,14,20]],[.18,[28,26,58]],[.38,[84,34,92]],[.56,[160,52,82]],[.72,[222,96,56]],[.86,[246,170,74]],[1,[255,246,208]]];
const heat=v=>{v=Math.max(0,Math.min(1,v));let i=1;while(i<RAMP.length-1&&RAMP[i][0]<v)i++;const [a,p]=RAMP[i-1],[b,q]=RAMP[i],u=(v-a)/(b-a);return (Math.round(p[0]+(q[0]-p[0])*u)<<16)|(Math.round(p[1]+(q[1]-p[1])*u)<<8)|Math.round(p[2]+(q[2]-p[2])*u);};
/** Level in dB at each (time, log-frequency) cell. Long windows below, short ones above, as ears do. */
export function spectrogram(x,rate,w,h,lo=40,hi=17000){
  const sizes=[8192,4096,2048,1024],edges=[260,900,2600,1e9],out=new Float32Array(w*h).fill(-140);
  for(let s=0;s<sizes.length;s++){
    const n=sizes[s],re=new Float64Array(n),im=new Float64Array(n),win=Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n)),k=4/n,rows=[];
    for(let y=0;y<h;y++){const f=lo*Math.pow(hi/lo,1-(y+.5)/h);if(f<=edges[s]&&(s===0||f>edges[s-1])&&f<rate/2)rows.push([y,lo*Math.pow(hi/lo,1-(y+1)/h)*n/rate,lo*Math.pow(hi/lo,1-y/h)*n/rate]);}
    if(!rows.length)continue;
    for(let c=0;c<w;c++){
      const at=Math.round((c+.5)/w*x.length-n/2);im.fill(0);for(let i=0;i<n;i++)re[i]=(x[at+i]??0)*win[i];fft(re,im);
      for(const [y,a,b] of rows){let m=0;const i0=Math.max(1,Math.floor(a)),i1=Math.min(n/2-1,Math.max(i0,Math.floor(b)));for(let i=i0;i<=i1;i++)m=Math.max(m,re[i]*re[i]+im[i]*im[i]);out[y*w+c]=20*Math.log10(Math.sqrt(m)*k+1e-9);}
    }
  }
  return out;
}
/** One sound drawn into a sheet: its outline above, its spectrum below. */
export function draw(sheet,X,Y,W,H,chans,rate,title,note='',range=78){
  const L=34,T=20,wave=Math.round(H*.17),w=W-L-4,h=H-T-wave-14,x=chans[0],mono=chans[1]?x.map((v,i)=>(v+chans[1][i])/2):x,secs=x.length/rate;
  let top=0;for(const v of mono)top=Math.max(top,Math.abs(v));sheet.rect(X,Y,W,H,0x1b1e24);sheet.text(X+4,Y+4,title,0xfff0cf,2);sheet.text(X+4+title.length*10+8,Y+8,note,0x9fb0b8);
  for(let c=0;c<w;c++){const a=Math.floor(c/w*x.length),b=Math.max(a+1,Math.floor((c+1)/w*x.length));let lo=0,hi=0;for(let i=a;i<b;i++){lo=Math.min(lo,mono[i]);hi=Math.max(hi,mono[i]);}const m=Y+T+wave/2,k=wave/2/(top||1);for(let y=Math.round(m-hi*k);y<=Math.round(m-lo*k);y++)sheet.dot(X+L+c,y,0x86b7a8);}
  const s=spectrogram(mono,rate,w,h);let max=-200;for(const v of s)max=Math.max(max,v);
  for(let y=0;y<h;y++)for(let c=0;c<w;c++)sheet.dot(X+L+c,Y+T+wave+y,heat((s[y*w+c]-max+range)/range));
  for(const f of [50,100,200,500,1000,2000,5000,10000]){const y=Math.round(Y+T+wave+h*(1-Math.log(f/40)/Math.log(17000/40)));sheet.text(X+4,y-3,f>=1000?f/1000+'K':f,0x8d98a0);sheet.rect(X+L-4,y,4,1,0x8d98a0);}
  const step=[.02,.05,.1,.2,.5,1,2,5,10,20].find(v=>secs/v<=9)??30;for(let t=0;t<secs;t+=step){const c=X+L+Math.round(t/secs*w);sheet.rect(c,Y+H-14,1,4,0x8d98a0);sheet.text(c+2,Y+H-9,Number(t.toFixed(2)),0x8d98a0);}
}
/** A float WAV any editor will open. */
export function wav(chans,rate){
  const n=chans[0].length,c=chans.length,b=Buffer.alloc(44+n*c*3);b.write('RIFF',0);b.writeUInt32LE(36+n*c*3,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(c,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*c*3,28);b.writeUInt16LE(c*3,32);b.writeUInt16LE(24,34);b.write('data',36);b.writeUInt32LE(n*c*3,40);
  let p=44;for(let i=0;i<n;i++)for(let k=0;k<c;k++){b.writeIntLE(Math.max(-8388608,Math.min(8388607,Math.round(chans[k][i]*8388607))),p,3);p+=3;}
  return b;
}

// ---- the workshop -----------------------------------------------------------------
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
/** A page with the bench on it, and somewhere for it to put what it makes. */
export async function workshop({flags=[]}={}){
  const {createServer}=await import('vite'),require=createRequire('/opt/node22/lib/node_modules/');let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=createRequire(import.meta.url)('playwright'));}
  const kept=new Map(),keep={name:'keep',configureServer(s){s.middlewares.use('/__keep',(req,res)=>{const name=new URL(req.url,'http://x').searchParams.get('name'),parts=[];req.on('data',d=>parts.push(d));req.on('end',()=>{const b=Buffer.concat(parts),f=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),n=f.length/2;kept.set(name,[f.slice(0,n),f.slice(n)]);res.end('ok');});});}};
  const server=await createServer({root,configFile:root+'/vite.config.ts',logLevel:'silent',server:{port:0,host:'127.0.0.1',hmr:false},plugins:[keep]});await server.listen();
  const base='http://127.0.0.1:'+server.httpServer.address().port,browser=await chromium.launch({args:flags}),gripes=[];
  const open=async()=>{const page=await browser.newPage();page.on('pageerror',e=>gripes.push('page: '+e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')gripes.push(m.type()+': '+m.text());});await page.goto(base+'/listen.html');await page.waitForFunction(()=>window.bench,null,{timeout:60000});return page;};
  return {base,browser,open,gripes,kept,close:async()=>{await browser.close();await server.close();}};
}
const f1=v=>v.toFixed(1),pad=(s,n)=>String(s).padEnd(n),lead=(s,n)=>String(s).padStart(n);
const table=(title,cols,rows)=>{const w=cols.map((c,i)=>Math.max(c.length,...rows.map(r=>String(r[i]).length)));console.log('\n'+title);console.log(cols.map((c,i)=>i?lead(c,w[i]):pad(c,w[i])).join('  '));for(const r of rows)console.log(r.map((v,i)=>i?lead(v,w[i]):pad(v,w[i])).join('  '));};
const mono=([l,r])=>l.map((v,i)=>(v+r[i])/2),every=(x,k)=>{const o=new Float32Array(Math.floor(x.length/k)),c=1-Math.exp(-2*Math.PI*.35/k);let a=0,b=0;for(let i=0;i<x.length;i++){a+=c*(x[i]-a);b+=c*(a-b);if(i%k===0&&i/k<o.length)o[i/k]=b;}return o;};
/** There is one of each of these, and it is a machine or a dream, and it ought to be the same every time. */
const ONE=new Set(['horn','whistle','undertow','pianoRoll','pianoNote','tuningFork','soft']);
const alike=(a,b)=>{let s=0,p=0,q=0;for(let i=0;i<Math.min(a.length,b.length);i++){s+=a[i]*b[i];p+=a[i]*a[i];q+=b[i]*b[i];}return s/Math.sqrt(p*q+1e-20);};
const top=c=>Math.max(M.peakDb(c[0]),M.peakDb(c[1])),dc=c=>Math.max(Math.abs(M.offset(c[0])),Math.abs(M.offset(c[1])));

async function main(){
  const args=process.argv.slice(2),flag=(k,d)=>{const i=args.indexOf('--'+k);return i<0?d:args[i+1];},only=flag('only')?.split(','),kinds=(flag('kinds')??'family,cues,place,beds,themes,mix,live').split(','),out=resolve(flag('out',root+'/dist/listen')),secs=Number(flag('secs',0));
  mkdirSync(out,{recursive:true});const shop=await workshop(),page=await shop.open(),bench=await page.evaluate(()=>({cues:window.bench.cues,beds:window.bench.beds,themes:window.bench.themes})),report={faults:[]},bad=[];
  const mine=l=>l.filter(n=>!only||only.includes(n)),fail=(what)=>{bad.push(what);};
  const get=async e=>{const r=await page.evaluate(x=>window.bench.errand(x),e),c=shop.kept.get(e.name);shop.kept.delete(e.name);report.faults.push(...r.faults);return Object.assign(c,{info:r});};
  /** One blow or several, after a little silence, which is then cut off. */
  const hit=async(name,secs,step,ear)=>{const w=.3,c=await get({name,secs:secs+w,ear,steps:[{...step,o:{...step.o,delay:w}}]});return Object.assign(c.map(x=>x.slice(Math.round(w*48000))),{info:c.info});};
  const save=(name,c)=>writeFileSync(`${out}/${name}.wav`,wav(c,48000));
  const sheetOf=(file,list,cols,W,H)=>{const s=new Sheet(W*cols+8,Math.ceil(list.length/cols)*(H+8)+8,0x101216);list.forEach(([title,c,note],i)=>draw(s,4+(i%cols)*W,4+Math.floor(i/cols)*(H+8),W-8,H,c,48000,title,note));s.save(`${out}/${file}.png`);};
  const trim=(c,s)=>c.map(x=>x.subarray(0,Math.min(x.length,Math.round(s*48000))));

  if(kinds.includes('family')){
    // The seven that anybody may ring. Do they keep time, and do they belong to each other?
    const kin=mine(['bell','wrenchRail','pianoNote','tuningFork','drum','knock','peck']),rows=[],pics=[],found={};report.family={};
    for(const cue of kin){
      const wood=cue==='knock'||cue==='peck',one=await hit(cue,3,{play:cue,o:{seed:11}}),p=M.partials(one[0],{from:wood?.006:.03,seconds:wood?.16:.7,floor:46,max:18}).sort((a,b)=>a.f-b.f);found[cue]=p;
      const on=KIN.map(k=>p.filter(q=>Math.abs(M.cents(q.f,k))<45).sort((a,b)=>b.db-a.db)[0]),off=[],seed=5,longest=[0,.21,.43,1.18,1.39],blows=[],above=cue==='knock'||cue==='drum'?2000:3000;
      // Each blow is rendered by itself, and then looked for in the rhythm by the quiet just before it and its first few milliseconds.
      for(let k=0;k<longest.length;k++){const x=high(mono(await hit(cue+k,.4,{play:cue,o:{seed:nth(seed,k)}})),above),p=Math.pow(10,(M.peakDb(x)-24)/20);let i=0;while(Math.abs(x[i])<p)i++;blows.push(Float32Array.from({length:900},(_,j)=>x[i-200+j]??0));}
      for(const beats of [[0,.34,1.76],longest,[0,.42,.63,1.04]]){
        const r=await hit(cue+'~',beats.at(-1)+1.6,{rhythm:cue,beats,o:{seed}}),x=high(mono(r),above);let zero=0;
        beats.forEach((b,k)=>{const w=blows[k],c=k?zero+Math.round(b*48000):1200,reach=k?480:1200;let best=-1,at=0;for(let i=c-reach;i<=c+reach;i++){let s=0,e=1e-12;for(let j=0;j<w.length;j++){const v=x[i+j]??0;s+=v*w[j];e+=v*v;}const q=s/Math.sqrt(e);if(q>best){best=q;at=i;}}if(!k)zero=at;off.push(Math.abs(at-c)/48*(k?1:0));});
        if(beats.length===3){save('rhythm-'+cue,r);pics.push([cue,r,'two quick, a long wait, one more']);}
      }
      const worst=Math.max(...off);if(!(worst<=2))fail(`${cue} keeps time to ${worst.toFixed(1)} ms`);
      rows.push([cue,...on.map(q=>q?`${q.f.toFixed(0)} (${q.db.toFixed(0)})`:'.'),worst.toFixed(2)]);report.family[cue]={partials:p.map(q=>[Number(q.f.toFixed(1)),Number(f1(q.db))]),worstMs:Number(worst.toFixed(2))};
    }
    table('THE FAMILY: which of the bell\'s own notes each of them has, Hz (dB under its loudest), and the worst beat, ms',['',...KIN.map(k=>k.toFixed(0)),'late'],rows);
    if(found.bell)table('How much of each one\'s ringing is on a note the bell has',['','part','on'],kin.filter(k=>k!=='bell').map(k=>{const s=M.shared(found[k],found.bell,40);report.family[k].withBell=Number(s.part.toFixed(2));return [k,s.part.toFixed(2),s.on.join(' ')];}));
    if(pics.length)sheetOf('family',pics,2,900,300);
  }
  if(kinds.includes('cues')){
    const rows=[],pics=[];report.cues={};
    for(const cue of mine(bench.cues)){
      const a=await hit(cue,8.6,{play:cue,o:{seed:1}}),b=await hit(cue+'!',4,{play:cue,o:{seed:1,force:1}}),c=await hit(cue+'=',4,{play:cue,o:{seed:1}}),d=await hit(cue+'+',4,{play:cue,o:{seed:2}});
      const x=mono(a),len=(()=>{let i=x.length-1;const k=Math.pow(10,-75/20);while(i>0&&Math.abs(x[i])<k)i--;return i/48000;})(),same=alike(trim(a,4)[0],c[0]),other=alike(c[0],d[0]),v={lufs:M.heard(a),peak:top(a),hard:top(b),centroid:M.centroid(trim(a,Math.max(.2,len))[0]),decay:M.decay(x),secs:len,dc:dc(a),clicks:M.clicks(a[0]).length,same,other,nodes:a.info.nodes};
      report.cues[cue]=v;if(v.hard>-3)fail(`${cue} peaks at ${f1(v.hard)} dBFS`);if(same<.99999)fail(`${cue} is not itself twice`);if(other>.999&&!ONE.has(cue))fail(`${cue} never changes`);
      rows.push([cue,f1(v.lufs),f1(v.peak),f1(v.hard),v.centroid.toFixed(0),v.decay.toFixed(2),v.secs.toFixed(2),v.dc.toExponential(0),v.clicks,other.toFixed(2),v.nodes]);save('cue-'+cue,trim(a,len+.1));pics.push([cue,trim(a,Math.max(.3,len)),`${f1(v.lufs)} LUFS  ${v.centroid.toFixed(0)} HZ`]);
    }
    rows.sort((p,q)=>q[1]-p[1]);table('CUES, loudest first: loudest 125 ms LUFS, peak dBFS in the ordinary way and struck as hard as it goes, centre Hz, seconds to fall 60 dB, length, DC, grains the click finder noticed, likeness of two seeds, nodes',['','LUFS','peak','hard','Hz','T60','secs','DC','grains','alike','nodes'],rows);
    if(pics.length)sheetOf('cues',pics,5,400,230);
  }
  if(kinds.includes('place')){
    // The same bell from beside it, across the square, and from the far side of the river.
    const rows=[],pics=[];report.place={};
    for(const [name,ear,at] of [['beside you',[-199,3.5,6],[-198,5,7.2]],['200 m of water',[3,3.5,7.2],[-197,5,7.2]],['the other bank',[203,3.5,.8],[-198,5,7.2]]]){
      const e={at:ear,facing:[-1,0,0],room:'open'},c=await hit(name,5,{play:'bell',o:{seed:1,at}},e),x=mono(c),far=Math.hypot(...ear.map((v,i)=>v-at[i])),first=(()=>{const p=Math.pow(10,(M.peakDb(x)-26)/20);let i=0;while(Math.abs(x[i])<p)i++;return i/48000;})();
      const v={far,late:first,expected:far/345.6,lufs:M.heard(c),centroid:M.centroid(trim(c,2)[0])};report.place[name]=v;if(Math.abs(v.late-v.expected-.005)>.02)fail(`the bell from ${name} arrives at ${v.late.toFixed(3)} s`);rows.push([name,far.toFixed(0),v.late.toFixed(3),v.expected.toFixed(3),f1(v.lufs),v.centroid.toFixed(0),c.info.nodes]);save('bell-'+name.replace(/ /g,'-'),c);pics.push(['bell '+name,trim(c,4),`${far.toFixed(0)} M`]);
    }
    for(const [name,ear] of [['hall',{at:[230,4,32],facing:[0,0,1],room:'wood'}],['cabin',{at:[-198,5.4,7.2],facing:[1,0,0],room:'wood'}],['iron',{at:[-288,3.7,-16],facing:[1,0,0],room:'iron'}],['cloth',{at:[233,4,9.5],facing:[1,0,0],room:'cloth'}],['open',{at:[226,3.7,-2],facing:[1,0,0],room:'open'}],['under water',{at:[0,-6,0],facing:[1,0,0],room:'water'}]]){const at=[ear.at[0]+1.5,ear.at[1]-.4,ear.at[2]+3.5],c=await get({name:'room '+name,secs:4,ear,steps:[{play:'hammer',o:{seed:2,at,delay:.3}},{t:2,play:'knock',o:{seed:2,at}}]});const x=mono(c),v={rt:M.decay(x.subarray(14400,96000)),lufs:M.heard(c)};report.place['room '+name]=v;rows.push(['a hammer: '+name,'4','.','.',f1(v.lufs),M.centroid(c[0]).toFixed(0),c.info.nodes]);save('room-'+name.replace(/ /g,'-'),c);pics.push(['hammer, knock: '+name,c,`T60 ${v.rt.toFixed(2)} S`]);}
    table('PLACE',['','metres','arrives s','should be s','LUFS','Hz','nodes'],rows);sheetOf('place',pics,3,620,260);
  }
  if(kinds.includes('beds')){
    const rows=[],pics=[],n=secs||30;report.beds={};
    for(const bed of mine(bench.beds))for(const o of bed==='worksBusy'?[{busy:0},{busy:.5},{busy:1}]:bed==='machine'?[{busy:.2},{busy:.9}]:[{}]){
      const name=bed+(o.busy!==undefined?` ${o.busy}`:''),c=await get({name,secs:n+2,steps:[{bed,o}]}),b=c.map(x=>x.subarray(72000)),x=mono(b),slow=every(x,4),r=M.repeats(slow,{probes:6},12000),k=M.rounds(x),v={lufs:M.programme(b),loudest:M.heard(b),peak:top(b),centroid:M.centroid(x),repeats:r.most,after:r.after,rounds:k.most,roundsAfter:k.after,dc:dc(b),clicks:M.clicks(b[0]).length,wide:1-Math.abs(alike(b[0],b[1])),ms:c.info.ms/n,nodes:c.info.nodes};
      report.beds[name]=v;if(v.repeats>.999)fail(`${name} comes round after ${r.after.toFixed(1)} s`);if(v.dc>1e-4)fail(`${name} has DC`);save('bed-'+name.replace(' ','-'),c);pics.push([name,b,`${f1(v.lufs)} LUFS`]);
      rows.push([name,f1(v.lufs),f1(v.loudest),f1(v.peak),v.centroid.toFixed(0),v.repeats.toFixed(2),v.after.toFixed(1),v.rounds.toFixed(2),v.wide.toFixed(2),v.dc.toExponential(0),v.clicks,v.ms.toFixed(0),v.nodes]);
    }
    table(`BEDS, ${n} s: loudness, loudest moment, peak, centre Hz, closest any half second comes to coming back (1 is a loop) and after how long, the same for the shape of the loudness, difference between the ears, DC, clicks, ms of work a second, nodes`,['','LUFS','max','peak','Hz','again','after','shape','wide','DC','clicks','ms/s','nodes'],rows);
    if(pics.length)sheetOf('beds',pics,3,620,260);
  }
  if(kinds.includes('themes')){
    const rows=[],pics=[],n=secs||60;report.themes={};
    for(const theme of mine(bench.themes)){
      const c=await get({name:theme,secs:n,steps:[{theme}]}),x=mono(c),quiet=(()=>{const l=M.loudness(c,48000,.4,.1);return l.filter(v=>v<-58).length/l.length;})(),solo=await get({name:theme+' 1',secs:20,steps:[{theme,o:{voices:1}}]}),v={lufs:M.programme(c),loudest:M.heard(c),peak:top(c),centroid:M.centroid(x),silence:quiet,dc:dc(c),clicks:M.clicks(c[0]).length,rounds:M.rounds(x).most,alone:M.programme(solo),ms:c.info.ms/n,nodes:c.info.nodes};
      report.themes[theme]=v;save('theme-'+theme,c);pics.push([theme,c,`${f1(v.lufs)} LUFS`]);rows.push([theme,f1(v.lufs),f1(v.loudest),f1(v.peak),v.centroid.toFixed(0),Math.round(quiet*100)+'%',v.rounds.toFixed(2),f1(v.alone),v.dc.toExponential(0),v.clicks,v.ms.toFixed(0),v.nodes]);
    }
    table(`THEMES, ${n} s: loudness, loudest moment, peak, centre Hz, how much of it is silence, how like itself later, loudness with one player, DC, clicks, ms of work a second, nodes`,['','LUFS','max','peak','Hz','rests','again','alone','DC','clicks','ms/s','nodes'],rows);
    if(pics.length)sheetOf('themes',pics,1,1800,290);
  }
  if(kinds.includes('mix')){
    const rows=[],loud=['bell','horn','whistle','phone','doorIron','press','splash','crossingBell','clap','coupling'].flatMap((play,i)=>[{t:4+i*.31,play,o:{force:1,gain:1.5}},{t:4.02+i*.31,play:'bell',o:{force:1,gain:1.5}}]);report.mix={};
    const a=await get({name:'everything',secs:12,steps:[{volume:[1,1]},{theme:'band'},{bed:'crowd'},{bed:'train'},{bed:'worksBusy',o:{busy:1}},{bed:'rain'},...loud]}),b=await get({name:'duck',secs:9,steps:[{theme:'hand'},{bed:'crowd'},{t:5,rhythm:'knock',o:{seed:1,force:.6}}]}),q=await get({name:'plain',secs:9,steps:[{theme:'hand'},{bed:'crowd'}]});
    report.mix.everything={peak:top(a),lufs:M.programme(a)};if(top(a)>-2.9)fail(`everything at once peaks at ${f1(top(a))} dBFS`);const g=(c,s,e)=>M.programme(c.map(x=>x.subarray(Math.round(s*48000),Math.round(e*48000))));
    report.mix.duck={before:g(b,3,4.8)-g(q,3,4.8),during:g(b,5.75,6.7)-g(q,5.75,6.7),after:g(b,8.2,9)-g(q,8.2,9)};const d=report.mix.duck;if(!(d.during<-3&&d.during>-9))fail(`a knock gets ${f1(d.during)} dB of room in its long wait`);if(Math.abs(d.before)>.3||Math.abs(d.after)>1)fail(`the band is ${f1(d.before)} dB out before a knock and ${f1(d.after)} after`);rows.push(['everything at once, volume 1',f1(M.programme(a)),f1(top(a)),a.info.nodes],['band and crowd before a knock, against without','.',f1(report.mix.duck.before),b.info.nodes],['in its long wait','.',f1(report.mix.duck.during),b.info.nodes],['afterwards','.',f1(report.mix.duck.after),b.info.nodes]);save('mix-everything',a);save('mix-duck',b);table('MIX',['','LUFS','dB','nodes'],rows);sheetOf('mix',[['everything at once',a,''],['band, crowd, and a knock at the door',b,'']],1,1200,300);
  }
  await page.close();if(shop.gripes.length)bad.push(...shop.gripes);await shop.close();
  if(kinds.includes('live'))await live(report,fail);
  if(report.faults.length)bad.push(...new Set(report.faults));writeFileSync(out+'/report.json',JSON.stringify(report,(k,v)=>typeof v==='number'?Number(v.toPrecision(5)):v,1));
  console.log(`\n${bad.length?'NOT RIGHT:\n  '+bad.join('\n  '):'Nothing out of place.'}\n${out}`);process.exit(bad.length?1:0);
}
// ---- in a real page, in real time ---------------------------------------------------
/** Goes in before anything else does: writes down every start, and listens at the door. */
const EAVES=()=>{
  window.__starts=[];const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t=0,...r){if(this.context instanceof AudioContext)window.__starts.push({t,now:this.context.currentTime,secs:this.buffer?.duration??0});return start.call(this,t,...r);};
  const join=AudioNode.prototype.connect;AudioNode.prototype.connect=function(to,...r){if(to===this.context.destination&&this.context instanceof AudioContext){const a=this.context.createAnalyser();a.fftSize=4096;join.call(this,a);window.__clock=()=>a.context.currentTime;window.__ear=()=>{const x=new Float32Array(4096);a.getFloatTimeDomainData(x);let p=0;for(const v of x)p=Math.max(p,Math.abs(v));return 20*Math.log10(p+1e-9);};}return join.call(this,to,...r);};
};
const DEAF=()=>{delete window.AudioContext;delete window.webkitAudioContext;};
async function live(report,fail){
  const shop=await workshop(),r=report.live={},rows=[],row=(what,v)=>rows.push([what,v]),wait=ms=>new Promise(f=>setTimeout(f,ms));
  // Playwright counts its own questions as a touch. These are asked in a way that does not.
  const ask=async(page,f)=>{page.hands??=await page.context().newCDPSession(page);const v=await page.hands.send('Runtime.evaluate',{expression:`(${f})()`,awaitPromise:true,returnByValue:true,userGesture:false});if(v.exceptionDetails)throw Error(v.exceptionDetails.exception?.description??v.exceptionDetails.text);return v.result.value;};
  const open=async(first)=>{const page=await shop.browser.newPage();page.on('pageerror',e=>shop.gripes.push('page: '+e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')shop.gripes.push(m.type()+': '+m.text());});await page.addInitScript(first);page.born=Date.now();await page.goto(shop.base+'/listen.html');for(let i=0;i<600&&!await ask(page,()=>!!window.bench);i++)await wait(50);return page;};
  const state=p=>ask(p,()=>{const c=window.bench.sound.count();return {...c,ready:window.bench.sound.ready,ear:window.__ear?.()??-180,clock:window.__clock?.()??0};});
  const until=async(p,test,ms=6000)=>{const t=Date.now();for(;;){const s=await state(p);if(test(s))return Date.now()-t;if(Date.now()-t>ms)return Infinity;await wait(10);}};

  // Nobody has touched it. Things are asked for anyway.
  const p=await open(EAVES),s=await ask(p,async()=>{const s=window.bench.sound;window.held=s.bed('river');s.theme('hand');s.play('bell');s.rhythm('knock',[0,.34,1.76]);return {active:navigator.userActivation.hasBeenActive,opened:await s.unlock(),state:s.count().state,ready:s.ready};});
  await until(p,c=>c.waiting===0&&c.made>30,60000);r.shelfMs=Date.now()-p.born;await wait(900);r.untouched={...s,later:await ask(p,()=>window.bench.sound.count().state)};if(s.active)fail('the test touched the page itself');if(s.opened||s.ready||s.state!=='none'||r.untouched.later!=='none')fail('something was opened before anybody touched the page');row('before a touch',`context ${r.untouched.later}, unlock() ${s.opened}`);
  // The shelves fill while the page loads.
  const full=await ask(p,()=>window.bench.sound.count());row('shelves full after',`${(r.shelfMs/1000).toFixed(1)} s, ${full.shelf} sounds, ${(full.bytes/1e6).toFixed(1)} MB`);
  await p.mouse.click(5,5);r.openMs=await until(p,c=>c.ready);r.heardMs=await until(p,c=>c.ear>-60);if(!Number.isFinite(r.openMs)||!Number.isFinite(r.heardMs))fail('a touch did not open it');row('a touch opens it, and the river is there',`${r.openMs} ms, ${r.heardMs} ms more`);

  // A rhythm, and then the page seizes up for two seconds.
  const beats=[0,.34,1.76];r.rhythm=await p.evaluate(async beats=>{const s=window.bench.sound;window.held.stop(.1);s.theme(null,{seconds:0});await new Promise(f=>setTimeout(f,1500));window.__starts.length=0;s.rhythm('bell',beats,{seed:4});const end=performance.now()+2200;while(performance.now()<end);await new Promise(f=>setTimeout(f,300));return window.__starts.slice();},beats);
  const got=r.rhythm.map(x=>x.t),off=got.map((t,i)=>Math.abs(t-got[0]-beats[i])*1000);if(got.length!==3||Math.max(...off)>.03)fail(`with the page stuck, the bell was told ${got.map(t=>(t-got[0]).toFixed(4)).join(', ')}`);if(r.rhythm.some(x=>x.t<x.now))fail('a blow was handed over too late');row('a rhythm with the page stuck for 2.2 s',`${got.length} blows, worst ${Math.max(...off).toFixed(3)} ms out`);
  r.lead=await p.evaluate(async()=>{const s=window.bench.sound,out=[];for(const c of ['bell','knock','peck','wrenchRail','pianoNote','spoons','horn']){window.__starts.length=0;s.play(c,{seed:3});out.push([c,window.__starts.length?(window.__starts[0].t-window.__starts[0].now)*1000:-1]);await new Promise(f=>setTimeout(f,120));}return out;});for(const [c,ms] of r.lead)if(ms<0||ms>12)fail(`${c} was not ready to hand`);row('from asking to the first sample',`${Math.max(...r.lead.map(x=>x[1])).toFixed(1)} ms at most`);

  // Hush, and back again.
  await p.evaluate(()=>{const s=window.bench.sound;window.held=s.bed('rain');});await until(p,c=>c.ear>-60);
  for(const [name,off_,on] of [['mute',()=>window.bench.sound.mute(true),()=>window.bench.sound.mute(false)],['rest',()=>window.bench.sound.rest(),()=>window.bench.sound.wake()]]){
    await p.evaluate(off_);const quiet=await until(p,c=>c.ear<-90||c.state==='suspended',1500);await wait(250);const down=await state(p);await p.evaluate(on);const back=await until(p,c=>c.ready&&c.clock>down.clock+.09&&c.ear>-60,3000);   // the meter remembers what it heard before, so it is given a tenth of a second of something new
    r[name]={quiet,back,state:down.state};if(!(quiet<400)||down.state!=='suspended')fail(`${name} leaves it ${down.state}`);if(!Number.isFinite(back))fail(`it does not come back from ${name}`);row(name,`stopped, ${down.state}; back in ${back} ms`);
  }
  // An ordinary scene for ten seconds: a place, a boat, a tune, somebody walking, a bell.
  const cdp=await p.context().newCDPSession(p),sys=await shop.browser.newBrowserCDPSession(),ids=[];cdp.on('WebAudio.contextCreated',e=>{if(e.context.contextType==='realtime')ids.push(e.context.contextId);});await cdp.send('WebAudio.enable');await cdp.send('Performance.enable');
  const cpu=async()=>{const {processInfo}=await sys.send('SystemInfo.getProcessInfo');return Object.fromEntries(processInfo.map(q=>[q.type+q.id,q.cpuTime]));},busy=async()=>{const {metrics}=await cdp.send('Performance.getMetrics');return metrics.find(m=>m.name==='TaskDuration').value;};
  const rest0=await cpu(),t0=Date.now();await wait(3000);const rest1=await cpu(),idle=Object.keys(rest1).reduce((a,k)=>a+rest1[k]-(rest0[k]??0),0)/((Date.now()-t0)/1000);
  await p.evaluate(()=>{const s=window.bench.sound;window.held.stop();s.listen([-199,3.5,1.6],[1,0,0],'open');const a=window.around=new window.bench.Ambience(s);window.look=at=>{s.listen(at,[1,0,0],'open');a.update({at,facing:[1,0,0],room:'open',minute:1100,ferry:[-200,.5,7.2],works:.5});};window.look([-199,3.5,1.6]);s.theme('hand');});await wait(4000);
  const c0=await cpu(),b0=await busy(),u0=Date.now(),caps=[];r.scene=await p.evaluate(async()=>{const s=window.bench.sound;let most=0,sum=0,n=0;for(let i=0;i<100;i++){if(i%5===0)s.play('step',{at:[-199+i*.08,1.9,1.6]});if(i===20)s.rhythm('bell',[0,.34,1.76],{at:[-198,5,7.2]});window.look([-199+i*.08,3.5,1.6]);await new Promise(f=>setTimeout(f,100));const c=s.count();most=Math.max(most,c.nodes);sum+=c.nodes;n++;}return {most,mean:sum/n,hears:window.around.now};});
  const secs=(Date.now()-u0)/1000,c1=await cpu(),b1=await busy();for(const id of ids)try{const d=await cdp.send('WebAudio.getRealtimeData',{contextId:id});caps.push(d.realtimeData.renderCapacity);}catch{/* closed */}
  r.scene={...r.scene,mainShare:(b1-b0)/secs,cpuShare:Object.keys(c1).reduce((a,k)=>a+c1[k]-(c0[k]??0),0)/secs,idleShare:idle,audioThread:caps};if(r.scene.most>40)fail(`an ordinary scene has ${r.scene.most} nodes`);
  row('an ordinary scene',r.scene.hears.join(', ')+', a tune, somebody walking, a bell');row('its nodes',`${r.scene.mean.toFixed(0)}, ${r.scene.most} at most`);row('of one core: this page, all threads',`${(100*r.scene.cpuShare).toFixed(1)}%, against ${(100*idle).toFixed(1)}% with only rain`);row('of the main thread',`${(100*r.scene.mainShare).toFixed(1)}%`);if(caps.length)row('of the audio thread\'s time',caps.map(v=>(100*v).toFixed(1)+'%').join(' '));
  // Two hundred things in twenty seconds, and then everybody goes home. Does the count go back to where it was?
  r.leak=await p.evaluate(async()=>{const s=window.bench.sound;window.around.stop(.2);s.theme(null,{seconds:.3});await new Promise(f=>setTimeout(f,3500));const from=s.count().nodes,all=window.bench.cues;for(let i=0;i<200;i++){s.play(all[i%all.length],{at:[-199+3*Math.sin(i),2,1.6+3*Math.cos(i)],gain:.5});if(i%40===0){const h=s.bed(window.bench.beds[(i/40)*3]);setTimeout(()=>h.stop(.3),900);s.theme(window.bench.themes[i/40]);}await new Promise(f=>setTimeout(f,50));}s.theme(null,{seconds:.3});const most=s.count().most;await new Promise(f=>setTimeout(f,11000));const c=s.count();return {from,to:c.nodes,most,cues:c.cues,beds:c.beds,themes:c.themes,faults:c.faults};});
  if(r.leak.to>r.leak.from)fail(`${r.leak.to-r.leak.from} nodes were never put back`);report.faults.push(...r.leak.faults);row('nodes before, during and after a riot',`${r.leak.from}, ${r.leak.most}, ${r.leak.to}`);
  r.closed=await p.evaluate(async()=>{const s=window.bench.sound;s.dispose();s.play('bell');s.bed('river').stop();s.theme('band');await new Promise(f=>setTimeout(f,200));return {state:s.count().state,ready:s.ready,again:await s.unlock()};});if(r.closed.state!=='closed'||r.closed.ready||r.closed.again)fail('it does not close');row('disposed of',r.closed.state);await p.close();

  // A browser that has nothing to play it on.
  const d=await open(DEAF);r.deaf=await d.evaluate(async()=>{const s=window.bench.sound;s.play('bell');s.rhythm('knock',[0,.3]);const h=s.bed('river');h.set({gain:.3});h.stop();s.theme('band');s.listen([0,0,0],[1,0,0],'iron');s.volume(1,1);s.mute(true);s.mute(false);s.rest();s.wake();const ok=await s.unlock();return {ok,ready:s.ready,...s.count()};});await d.mouse.click(5,5);await wait(200);
  if(r.deaf.ok||r.deaf.ready||r.deaf.nodes)fail('without an AudioContext something still happens');row('with no AudioContext',`unlock() ${r.deaf.ok}, nothing thrown`);await d.close();
  console.log('\nLIVE');const w=Math.max(...rows.map(x=>x[0].length));for(const [a,b] of rows)console.log(pad(a,w)+'  '+b);if(shop.gripes.length)for(const g of new Set(shop.gripes))fail(g);await shop.close();
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
