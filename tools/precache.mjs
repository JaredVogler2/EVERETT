#!/usr/bin/env node
// Writes the list of real files and their hashes into the offline worker of a
// finished build, and the name of the version into its page, so that a page can
// tell when the files behind it are no longer its own. Run it after every build, and after anything else that touches
// the output, because a file that no longer matches will not be kept.
//   node tools/precache.mjs [dist/game]
import {createHash} from 'node:crypto';
import {readFile, readdir, stat, writeFile} from 'node:fs/promises';
import {join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
export const WORKER='everett-sw.js';
const HOLE=/\/\*LIST\*\/[\s\S]*?\/\*END\*\//, MARK=/<meta name="everett" content="[^"]*">/g;
/** Not part of the game, or not served by a host: the worker itself, source maps, dotfiles and a host's own settings. */
const skip=path=>path===WORKER||path.endsWith('.map')||path.split('/').some(p=>p.startsWith('.'))||['_headers','_redirects','CNAME'].includes(path);
const walk=async dir=>(await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]))).flat();
const sum=b=>createHash('sha256').update(b).digest('hex');
export async function precache(dir){
  const root=resolve(dir);
  if(!(await stat(join(root,'index.html')).catch(()=>null))?.isFile())throw Error('There is no index.html in '+root+'. Build first.');
  const source=await readFile(join(root,WORKER),'utf8').catch(()=>{throw Error(WORKER+' is missing from '+root+'. It is copied from public/ by the build.');});
  if(!HOLE.test(source))throw Error(WORKER+' has no place for the list.');
  const front=join(root,'index.html'), page=(await readFile(front,'utf8')).replace(MARK,''); if(!page.includes('</head>'))throw Error('index.html has no head to write the version in.');
  await writeFile(front,page); const files=[]; let bytes=0;
  for(const file of (await walk(root)).sort()){
    const path=relative(root,file).split(sep).join('/'); if(skip(path))continue;
    const b=await readFile(file); bytes+=b.length; files.push([path.split('/').map(encodeURIComponent).join('/'),sum(b)]);
  }
  const version=sum(JSON.stringify(files)).slice(0,16);
  const marked=page.replace('</head>',()=>`<meta name="everett" content="${version}"></head>`); await writeFile(front,marked); files.find(f=>f[0]==='index.html')[1]=sum(marked);
  await writeFile(join(root,WORKER),source.replace(HOLE,()=>`/*LIST*/ ${JSON.stringify({version,files})} /*END*/`));
  return {version,files,bytes};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{const {version,files,bytes}=await precache(process.argv[2]??'dist/game'); console.log(`${files.length} files, ${(bytes/1024).toFixed(0)} KB, version ${version}`);}
  catch(e){console.error(e.message);process.exitCode=1;}
}
