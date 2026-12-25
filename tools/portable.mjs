// Export the prologue as a double-clickable artifact with no external imports.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
const file = name => readFile(new URL('../study/'+name, import.meta.url),'utf8');
const source = async name => (await file(name)).replace(/^import .*;\n/gm,'').replace(/^export function /gm,'function ');
const app = (await file('play.mjs')).replace(/^import .*;\n/gm,'');
let css = await file('shore.css');
for (const still of ['pilotbig','pilotsmall','flightbig','flightsmall']) {
  const bytes=await readFile(new URL('../study/stills/'+still+'.webp',import.meta.url));
  css=css.replaceAll('./stills/'+still+'.webp','data:image/webp;base64,'+bytes.toString('base64'));
}
const bundle = '(()=>{\n"use strict";\n'+await source('crossing.mjs')+'\n'+await source('hangar.mjs')+'\n'+await source('butterfly.mjs')+
  '\nconst mountTide = (()=>{\n'+await source('tide.mjs')+'\nreturn mountTide;\n})();\n'+app+'\n})();';
const html = (await file('index.html')).replace('<link rel="stylesheet" href="./shore.css">',()=>'<style>\n'+css+'</style>')
  .replace('<script type="module" src="./play.mjs"></script>',()=>'<script>\n'+bundle+'\n</script>');
const dest = process.argv[2] || 'dist/EVERETT_First_Crossing.html';
await mkdir(dirname(dest),{recursive:true});
await writeFile(dest,html);
console.log(dest);
