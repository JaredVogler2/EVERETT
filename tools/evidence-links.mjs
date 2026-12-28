// Offline check of the inline links, images and ATX headings used by the
// production books. Existence cannot establish that a claim is true.
import { readFileSync, statSync } from 'node:fs';
import { extname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

function headings(md) {
  const ids = new Set();
  for (const [, title] of md.matchAll(/^#{1,6}\s+(.+)$/gm)) {
    const slug = title.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}_ -]/gu, '').replaceAll(' ', '-');
    let id = slug;
    for (let i = 1; ids.has(id); i++) id = slug + '-' + i;
    ids.add(id);
  }
  return ids;
}

export function checkLinks(base, files) {
  const pages = new Map(), anchors = new Map();
  const read = file => {
    if (!pages.has(file)) pages.set(file, readFileSync(file, 'utf8').replace(/^```[^\n]*\n[^]*?^```/gm, ''));
    return pages.get(file);
  };
  let n = 0;
  for (const file of files) {
    const page = resolve(base, file);
    for (const [, link] of read(page).matchAll(/\]\(([^)\n]+)\)/g)) {
      if (/^(?:https?:|mailto:)/i.test(link)) continue;
      const url = new URL(link, pathToFileURL(page));
      const target = fileURLToPath(url), source = relative(base, page) + ' → ' + link;
      const stat = statSync(target, { throwIfNoEntry:false });
      if (!stat) throw Error('Broken local link in ' + source);
      if (stat.isFile() && !stat.size) throw Error('Empty file linked in ' + source);
      if (url.hash && extname(target) === '.md') {
        if (!anchors.has(target)) anchors.set(target, headings(read(target)));
        if (!anchors.get(target).has(decodeURIComponent(url.hash.slice(1)))) throw Error('Missing heading linked in ' + source);
      }
      n++;
    }
  }
  return n;
}
