#!/usr/bin/env node
// Offline build-program reader. It never submits a prompt, spends credits or
// treats a file's existence as evidence of a good game.
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const base=fileURLToPath(new URL('..',import.meta.url));
const content=p=>readFileSync(resolve(base,p),'utf8');
const check=(ok,message)=>{ if (!ok) throw Error(message); };
const names=readdirSync(resolve(base,'prompts')).filter(f=>/^\d\d-.*\.md$/.test(f)).sort();
check(names.length===22,'Expected the 22 production briefs');
const ledger=content('PROGRESS.md');
const records=new Map();
for(const section of ledger.split(/^## /m).slice(1)){
  const id=section.match(/^(\d\d)\b/)?.[1];
  if(!id) continue;
  check(!records.has(id) && Number(id)<names.length,'Unexpected or duplicated phase '+id);
  const status=section.match(/^Status: (\w+)\s*$/m)?.[1];
  check(['open','active','blocked','passed'].includes(status),'Invalid status for '+id);
  if(status==='passed'){
    const ref=section.match(/^Evidence: \[[^\]]+\]\((evidence\/[\w./-]+\.md)\)/m)?.[1];
    check(ref&&!ref.includes('..')&&existsSync(resolve(base,ref))&&content(ref).trim().length>0,'Missing evidence for '+id);
  }
  records.set(id,status);
}
const phases=names.map((file,index)=>{
  const id=String(index).padStart(2,'0');
  const body=content('prompts/'+file);
  check(file.startsWith(id+'-') && body.startsWith('# '+id+' · ') && body.includes('## Build') && body.includes('## Prove it'),'Malformed brief '+file);
  return {id,file,body,status:records.get(id)??'open',title:body.split('\n')[0].slice(2)};
});
for(const f of ['prompts/README.md','AGENTS.md','START_HERE.md','README.md','PROGRESS.md',...['vision','simulation','people','butterfly','review'].map(n=>'directors-book/'+n+'.md')]){
  const md=content(f).replace(/^\x60{3}[\s\S]*?^\x60{3}/gm,'');
  for(const [,link] of md.matchAll(/\]\(([^)]+)\)/g)){
    if(/^(https?:|mailto:|#)/.test(link))continue;
    const path=fileURLToPath(new URL(link,new URL('../'+f,import.meta.url)));
    check(existsSync(path),'Broken local link in '+f+' → '+link);
  }
}
const open=phases.filter(p=>p.status!=='passed');
const mode=process.argv[2];
if(mode==='--next') console.log(open[0]?.body??'All gates have recorded evidence. Re-audit against the current build.');
else if(mode==='--check') console.log('Valid briefs, links and ledger · '+phases.length+' phases');
else if(mode==='--release'){
  if(open.length){console.error('Open gates: '+open.map(p=>p.id).join(', '));process.exitCode=1;}
  else console.log('Evidence index complete. Inspect actual results before recommending release.');
} else {
  for(const p of phases) console.log(p.status.padEnd(8),p.title);
  if(open[0])console.log('\nNext: prompts/'+open[0].file+' · node tools/program.mjs --next');
}
