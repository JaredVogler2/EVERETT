// Turns MakeHuman's CC0 people, clothes and skins into the small files that
// the game loads: node tools/people/build.mjs <source> [out] [only,these]
// <source> is what fetch.mjs leaves behind. Without a list everything is made.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Source } from './mh.mjs';
import { template, TUNED, WANT, ZONES } from './body.mjs';
import { order, rowsOf, basis, features, units } from './shapes.mjs';
import { skinning } from './weights.mjs';
import { Tailor } from './tailor.mjs';
import { WARDROBE, AIR } from './wardrobe.mjs';
import { Head, Style, STYLES, pack as packStyle } from './hair.mjs';
import { strands } from './strands.mjs';
import { ground, masks, settle, sheet, SKINS } from './skin.mjs';
import { packBody, packWear, packHair } from './pack.mjs';
import { own } from './own.mjs';
import { writePix, spread, halve } from './pix.mjs';

const [dir, to = 'public/people', only] = process.argv.slice(2).filter(a => !a.startsWith('--')); if (!dir) { console.error('node tools/people/build.mjs <source folder> [public/people] [body,own,hair,strands,skin,<garment>…]'); process.exit(1); }
const want = n => !only || only.split(',').includes(n) || only.split(',').includes('wear') && n in WARDROBE, out = resolve(to), log = (...a) => console.log(...a), kb = b => (b.length / 1024).toFixed(1) + ' KB', t0 = Date.now(); mkdirSync(join(out, 'wear'), { recursive: true });
const save = (name, b) => { writeFileSync(join(out, name), b); log(name, kb(b)); };

if (process.argv.includes('--tune')) { // how much each zone's care has to be bent to come out at WANT triangles
  const src = new Source(resolve(dir)), tuned = TUNED.map(l => [...l]); for (let r = 0; r < 14; r++) { const t = template(src, () => {}, tuned); let off = 0; t.levels.forEach((l, k) => ZONES.forEach((z, i) => { const got = l.zone.filter(x => x === i).length, goal = WANT[k][i]; if (!goal) return; off = Math.max(off, Math.abs(got - goal) / Math.max(goal, 60)); tuned[k][i] *= Math.min(3, Math.max(.33, (goal / Math.max(got, 1)) ** 1.25)); })); log(r, off.toFixed(3), t.levels.map(l => ZONES.map((_, i) => l.zone.filter(x => x === i).length).join(' ')).join(' | ')); if (off < .035) break; log(JSON.stringify(tuned.map(l => l.map(x => +x.toPrecision(3))))); } process.exit(0);
}
const T = template(new Source(resolve(dir)), () => {}), O = order(T), rows = rowsOf(T, O, T.plain), J = {}; O.jointNames.forEach((n, i) => { J[n] = [0, 1, 2].map(c => rows[(O.pts.length + i) * 3 + c]); });
const W = skinning(T, J), tl = new Tailor(T, O, W, J), head = new Head(tl); head.J.lipU ??= [0, head.eye - .066, .12]; log('ready', Date.now() - t0, 'ms');

if (want('body')) save('body.bin', packBody(T, O, W, basis(T, O, {}, log), features(T, O, log), units(T, O, log), process.argv.includes('--weigh') ? log : undefined));

if (want('own')) save('own.bin', own(T, W, log));

/** How much of each garment hangs free of the legs, below the hips. */
const FREE = { skirt: 1, nightshirt: 1, raincoat: 1, peacoat: 1, blouse: 0, jumper: 0, cardigan: 0, apron: 1 };
for (const [n, q] of Object.entries(WARDROBE)) {
  if (!want(n)) continue; const t = Date.now(), g = q.make(tl), wrong = tl.turned(g, q.head ? tl.head : tl.hull); if (wrong) log(`  ${n}: ${wrong} of ${g.tri.length / 3} faces turned the right way out`); if (AIR[n]) tl.outside(g, AIR[n]); tl.pack(g); tl.thin(g, q.want); tl.tie(g, { skirt: q.skirt ? J.hipL[1] - .02 : null, head: q.head }); const S = q.size ?? 512; tl.bake(g, S, q.bake);
  const b = packWear(tl, g, { how: FREE[n] ?? 0, air: AIR[n] ?? 0, ...(q.head && { head: 1 }), ...(q.feet && { feet: 1 }), ...(q.bag && { bag: 1 }), ...(q.over && { over: 1 }), ...(q.collar && { collar: q.collar }), ...(q.skirt && { skirt: 1 }) }); save(`wear/${n}.bin`, b);
  // four planes side by side: lean across, lean up, light, second colour
  const D = g.map.data, pic = new Uint8Array(S * S * 4), at = [[0, 0], [S, 0], [0, S], [S, S]]; for (let k = 0; k < 4; k++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) pic[(at[k][1] + y) * S * 2 + at[k][0] + x] = Math.round(Math.max(0, Math.min(1, D[(y * S + x) * 4 + k])) * 255);
  writePix(join(out, `wear/${n}.webp`), { w: S * 2, h: S * 2, n: 1, data: pic }, q.quality ?? 48); log(`wear/${n}.webp`, kb(readFileSync(join(out, `wear/${n}.webp`))), 'triangles', g.levels.map(l => l.tag.length).join(' '), Date.now() - t, 'ms');
}

if (want('hair')) { mkdirSync(join(out, 'hair'), { recursive: true }); let seed = 11, sum = 0; for (const [n, make] of Object.entries(STYLES)) { const g = new Style(head, seed += 7); make(g); const b = packHair(packStyle(g, i => O.at.get(i))); writeFileSync(join(out, 'hair', n + '.bin'), b); sum += b.length; } log('hair/*.bin', kb({ length: sum })); }

if (want('strands')) { // coverage at full size on top, lightness at half below
  const { size, data, L, K } = strands(896); spread(L, 1, size, size, K, 6); const half = halve(Float32Array.from(L), 1, size, size), H = size + size / 2, pic = new Uint8Array(size * H); for (let i = 0; i < size * size; i++) pic[i] = data[i * 2]; const d = half.data ?? half; for (let y = 0; y < size / 2; y++) for (let x = 0; x < size / 2; x++) pic[(size + y) * size + x] = Math.round(Math.max(0, Math.min(255, d[y * size / 2 + x])));
  writePix(join(out, 'hair.webp'), { w: size, h: H, n: 1, data: pic }, 52); log('hair.webp', kb(readFileSync(join(out, 'hair.webp'))));
}
if (want('skin')) {
  const S = 1024, g = ground(T, S), M = masks(T, head, g), n8 = x => Math.round(Math.max(0, Math.min(1, x)) * 255);
  SKINS.forEach((k, i) => { const { lum, red } = sheet(T, head, g, M, k, log), l = new Float32Array(S * S), r = new Float32Array(S * S); for (let o = 0; o < S * S; o++) { l[o] = Math.sqrt(Math.max(0, lum[o]) * .5) * 255; r[o] = (.5 + red[o] * .5) * 255; } settle(l, 1, g); settle(r, 1, g); const half = halve(r, 1, S, S), d = half.data ?? half, pic = new Uint8Array(S * S * 1.5); for (let o = 0; o < S * S; o++) pic[o] = Math.max(0, Math.min(255, Math.round(l[o]))); for (let y = 0; y < S / 2; y++) for (let x = 0; x < S / 2; x++) pic[(S + y) * S + x] = Math.max(0, Math.min(255, Math.round(d[y * S / 2 + x]))); writePix(join(out, `skin${i}.webp`), { w: S, h: S * 1.5, n: 1, data: pic }, 62); log(`skin${i}.webp`, kb(readFileSync(join(out, `skin${i}.webp`)))); });
  // twelve masks at half size, three across and four down
  const H = S / 2, pic = new Uint8Array(H * 4 * H * 3); M.forEach((m, a) => { for (let k = 0; k < 4; k++) { const p = Float32Array.from({ length: S * S }, (_, o) => m[o * 4 + k] * 255), h = halve(p, 1, S, S), d = h.data ?? h; for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) pic[(a * H + y) * H * 4 + k * H + x] = Math.max(0, Math.min(255, Math.round(d[y * H + x]))); } }); void n8; writePix(join(out, 'marks.webp'), { w: H * 4, h: H * 3, n: 1, data: pic }, 78); log('marks.webp', kb(readFileSync(join(out, 'marks.webp'))));
}
log('done', ((Date.now() - t0) / 1000).toFixed(0), 's'); void existsSync;
