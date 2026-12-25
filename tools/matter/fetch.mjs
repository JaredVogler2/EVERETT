// Downloads the surface scans named in list.json (all CC0) into a folder of
// your choosing, and writes down exactly what came: address, author, checksum.
//   node tools/matter/fetch.mjs <folder> [name…]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const here = new URL('.', import.meta.url).pathname, [dir, ...only] = process.argv.slice(2);
if (!dir) { console.error('Where to? node tools/matter/fetch.mjs <folder>'); process.exit(1); }
const list = JSON.parse(readFileSync(here + 'list.json', 'utf8')).layers.filter(l => !only.length || only.includes(l.name));
const lockAt = here + 'sources.json', lock = existsSync(lockAt) ? JSON.parse(readFileSync(lockAt, 'utf8')) : {};
const sha = b => createHash('sha256').update(b).digest('hex');
// curl, because it already knows how to get out of here.
const get = url => execFileSync('curl', ['-sSfL', '--retry', '4', '--retry-delay', '2', '-m', '240', url], { maxBuffer: 1 << 30 });

// Some layers borrow a mask, or are made of several scans.
const extra = list.flatMap(l => [...(l.parts ?? []), ...(l.mask?.startsWith('polyhaven:') || l.mask?.startsWith('ambientcg:') ? [l.mask.split(':').slice(0, 2).join(':')] : [])]).map(from => ({ name: from.split(':')[1], from }));
for (const l of [...list.filter(l => !l.parts), ...extra]) {
  const [site, id] = l.from.split(':'), to = join(dir, l.name); mkdirSync(to, { recursive: true });
  const files = {};
  if (site === 'polyhaven') {
    const info = JSON.parse(get(`https://api.polyhaven.com/info/${id}`)), all = JSON.parse(get(`https://api.polyhaven.com/files/${id}`));
    for (const [as, key] of [['color', 'Diffuse'], ['normal', 'nor_gl'], ['rough', 'Rough'], ['height', 'Displacement']]) {
      const f = all[key]?.['1k']?.jpg ?? all[key]?.['1k']?.png; if (!f) continue;
      const at = join(to, as + f.url.slice(f.url.lastIndexOf('.'))), bytes = existsSync(at) ? readFileSync(at) : get(f.url);
      if (createHash('md5').update(bytes).digest('hex') !== f.md5) throw new Error(`${l.name}: ${f.url} is not what it says it is`);
      writeFileSync(at, bytes); files[as] = { url: f.url, sha256: sha(bytes) };
    }
    lock[l.name] = { from: l.from, page: `https://polyhaven.com/a/${id}`, authors: Object.keys(info.authors), license: 'CC0 1.0', files };
  } else {
    const url = `https://ambientcg.com/get?file=${id}_1K-JPG.zip`, zip = join(to, 'all.zip'); if (!existsSync(zip)) writeFileSync(zip, get(url));
    execFileSync('unzip', ['-qo', zip, '-d', to]);
    for (const [as, key] of [['color', 'Color'], ['normal', 'NormalGL'], ['rough', 'Roughness'], ['height', 'Displacement'], ['mask', 'Opacity']]) { const at = join(to, `${id}_1K-JPG_${key}.jpg`); if (existsSync(at)) { const b = readFileSync(at); writeFileSync(join(to, as + '.jpg'), b); files[as] = { in: `${id}_1K-JPG_${key}.jpg`, sha256: sha(b) }; } }
    lock[l.name] = { from: l.from, page: `https://ambientcg.com/a/${id}`, authors: ['Lennart Demes (ambientCG)'], license: 'CC0 1.0', url, sha256: sha(readFileSync(zip)), files };
  }
  console.log(l.name.padEnd(9), l.from.padEnd(34), Object.keys(files).join(' '));
}
writeFileSync(lockAt, JSON.stringify(Object.fromEntries(Object.entries(lock).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + '\n');
