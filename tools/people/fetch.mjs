// Fetches the data that EVERETT's people are made from, checks it, and lays it
// out the way build.mjs wants it: node tools/people/fetch.mjs <folder>
//   --from <folder>   use archives that are already on this machine
//   --print           only say what would be fetched, and the content sums
// Everything here is CC0. Nothing is run, and nothing but the named folders is
// unpacked. Needs curl, Node 22 and about 1 GB of room.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, fstatSync, mkdirSync, openSync, readSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { inflateRawSync } from 'node:zlib';

const HOST = 'https://files.makehumancommunity.org/', SYS = 'clothes/', suits = ['male_casualsuit01', 'male_casualsuit02', 'male_casualsuit05', 'male_casualsuit06', 'male_elegantsuit01', 'female_elegantsuit01', 'shoes01', 'shoes02'];
/** file: its name here. at: where from. into: folder. take: what is unpacked, with `cut` taken off the front. sum: of the archive. inner: of what is unpacked, whatever the archive is wrapped in. */
export const SOURCES = [
  { file: 'mpfb2-20261225.zip', at: HOST + 'plugins/mpfb2-20261225.zip', else: HOST + 'plugins/mpfb2-latest.zip', bytes: 44979925, sum: 'c49a263394f755c80c801b3d7f5c14343f7a6f403a7e77413c4027cf1829809e', inner: '4aca4ab2365a6171a554a79bf95d37b3b07339e1e5f0e5fc5b417b3231799fd7', into: 'mpfb', cut: 'mpfb/data/', what: 'the base mesh, its weights, 1,477 shape targets and a few masks (MPFB 2.0.18; only its data folder, which is CC0, never its code)', take: ['mpfb/data/3dobjs/base.obj', 'mpfb/data/rigs/standard/', 'mpfb/data/targets/', 'mpfb/data/textures/mpfb_', 'mpfb/data/mesh_metadata/hm08.mirror', 'mpfb/data/mesh_metadata/basemesh_vertex_groups.json'] },
  { file: 'makehuman_system_assets_cc0.zip', at: HOST + 'asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip', bytes: 280737770, sum: 'b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107', inner: 'cb8b8e2990578a351033194e3bb3df5c09fdd07c75f044620de34f158029294a', into: 'packs/makehuman_system_assets_cc0', cut: '', what: 'eight suits and pairs of shoes, and six skins', take: [...suits.map(s => SYS + s + '/'), ...['young', 'middleage', 'old'].flatMap(a => ['female', 'male'].map(s => `skins/${a}_caucasian_${s}/`))] },
  { file: 'shirts01_cc0.zip', at: HOST + 'asset_packs/shirts01/shirts01_cc0.zip', bytes: 24479483, sum: 'a5a723b0e84a109bb190fcfeac7f1de4138d875da3e30fe5b3340eac9f38bcd3', inner: '0257e80b516ecc0a242da365bcd04f524b3a2732e73bbfe24e714ffd2cff690f', into: 'packs/shirts01_cc0', cut: '', what: 'one sweater', take: [SYS + 'toigo_fisherman_sweater/'] },
  { file: 'shoes01_cc0.zip', at: HOST + 'asset_packs/shoes01/shoes01_cc0.zip', bytes: 82953569, sum: 'ded3f70428505eabbf1f6d7b5f61196a7366ef20757103d276ad0ed336c35ada', inner: 'bdef3fe9fd2d92b7e5c09ee9343f3e8a59e990305d7502ba6a34dc73731b9435', into: 'packs/shoes01_cc0', cut: '', what: 'one pair of boots, one pair of flats', take: [SYS + 'toigo_ankle_boots_male/', SYS + 'toigo_ballet_flats/'] },
  { file: 'faceunits01.zip', at: HOST + 'functional/faceunits01.zip', bytes: 257821, sum: 'd113107bd7eb59f3af4df6fc0ec29bfcc593f496d0b336aec14f086a80ce7146', inner: 'c832999244bc19384fd7888c1c60197fac4360aa063935452296796455ad3d3d', into: 'packs/faceunits01', cut: '', what: '52 movements of the face', take: ['targets/'] },
  { file: 'visemes01.zip', at: HOST + 'functional/visemes01.zip', bytes: 179683, sum: 'f61f4f36bb4fe43486efa2a644eea9d6760e510bde10eecc97a4ddf28424e4d3', inner: '7a0134a5554766d006b0354b0a76e820e2faa34f69b1830910ef65712847fc7b', into: 'packs/visemes01', cut: '', what: 'mouth shapes for speaking', take: ['targets/'] },
];

const sha = b => createHash('sha256').update(b).digest('hex');
/** The little of the zip format that is needed: the list at the end, then each file by itself. */
function* unzip(path, wanted) {
  const f = openSync(path, 'r'), size = fstatSync(f).size, read = (at, n) => { const b = Buffer.alloc(n); readSync(f, b, 0, n, at); return b; };
  try {
    const tail = read(Math.max(0, size - 65557), Math.min(size, 65557)), end = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])); if (end < 0) throw new Error(path + ' is not a zip archive'); const list = read(tail.readUInt32LE(end + 16), tail.readUInt32LE(end + 12));
    for (let i = 0; i + 46 <= list.length && list.readUInt32LE(i) === 0x02014b50;) {
      const how = list.readUInt16LE(i + 10), packed = list.readUInt32LE(i + 20), full = list.readUInt32LE(i + 24), n = list.readUInt16LE(i + 28), name = list.toString('utf8', i + 46, i + 46 + n), at = list.readUInt32LE(i + 42); i += 46 + n + list.readUInt16LE(i + 30) + list.readUInt16LE(i + 32);
      if (name.endsWith('/') || !wanted(name)) continue; if (name.startsWith('/') || name.includes('\\') || name.split('/').includes('..')) throw new Error('a file that wants to be somewhere else: ' + name);
      const head = read(at, 30), body = read(at + 30 + head.readUInt16LE(26) + head.readUInt16LE(28), packed), out = how === 8 ? inflateRawSync(body, { maxOutputLength: Math.max(1, full) }) : body; if (out.length !== full) throw new Error('cut short: ' + name); yield [name, out];
    }
  } finally { closeSync(f); }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const args = process.argv.slice(2), i = args.indexOf('--from'), from = i < 0 ? null : resolve(args[i + 1]), print = args.includes('--print'), dir = args.find((a, k) => !a.startsWith('--') && k !== i + 1 || i < 0 && !a.startsWith('--'));
  if (!dir) { console.error('node tools/people/fetch.mjs <folder> [--from <folder with the archives>] [--print]'); process.exit(1); }
  const to = resolve(dir); for (const s of SOURCES) {
    const zip = join(from ?? join(to, 'zips'), s.file); console.log(`${s.file}, ${(s.bytes / 1e6).toFixed(1)} MB: ${s.what}`); if (print && !existsSync(zip)) { console.log('  ' + s.at); continue; }
    if (!existsSync(zip)) { if (from) throw new Error('not there: ' + zip); mkdirSync(dirname(zip), { recursive: true }); const get = a => execFileSync('curl', ['-fL', '--retry', '3', '-o', zip, a], { stdio: 'inherit' }); try { get(s.at); } catch (e) { if (!s.else) throw e; console.log('  not there any more, trying ' + s.else); get(s.else); } }
    const all = createHash('sha256'), sums = []; for (const [name, bytes] of unzip(zip, n => s.take.some(t => n.startsWith(t)))) { const short = name.slice(s.cut.length); sums.push(short + ' ' + sha(bytes)); if (print) continue; const p = join(to, s.into, short); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, bytes); }
    const inner = all.update(sums.sort().join('\n')).digest('hex'), whole = sha(await import('node:fs').then(m => m.readFileSync(zip))); console.log(`  ${sums.length} files, content ${inner}`);
    // MPFB is packed anew every night. What counts is that the files inside are the same.
    if (s.inner && inner !== s.inner) throw new Error(`${s.file}: its content is not what these people were made from`); if (whole !== s.sum) console.log('  the archive itself is packed differently now, its content is the same');
  }
  console.log('Now: node tools/people/build.mjs ' + dir);
}
