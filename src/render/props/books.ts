// Paper that has been bound: stapled, sewn, clipped or held shut with a rubber
// band. Same rule as loose sheets. The cover faces +Z with its top at +Y.
import type { Options } from '../pieces/index.ts';
import { BILL, FLAT, WALK, bus, copied, fives, mugRing, thumb, toner } from './art.ts';
import { pencilIn } from './desk.ts';
import { S, recolor } from './stuff.ts';
import { Shop, arc, blend, circle, clamp, curl, curve, cuts, ease, gather, held, mix, oblong, oval, type Mesh, type Paint, type V2, type V3 } from './shop.ts';

const TAPE: Paint = { c: 0x2a2b2e, m: 13, vary: 0 };

/** Letters punched into plastic tape, one at a time, by somebody with a label gun. */
function label(k: Shop, t: string, x: number, y: number, h: number, a = 0, tape = TAPE) {
  k.push().move(x, y, 0).roll(a); const w = t.length * h * 0.78 + h * 0.7; k.paint(tape).fill([[-w / 2, -h * 0.72], [w / 2, -h * 0.75], [w / 2, h * 0.72], [-w / 2, h * 0.7]], 0.2); k.paint(S.white); [...t].forEach((c, i) => k.text(c, h * 0.82, (i - (t.length - 1) / 2) * h * 0.78, -h * 0.41 + (k.rand() - 0.5) * h * 0.09, { weight: h * 0.13, z: 0.3 })); k.pop();
}

/** A book about hands, made on the office copier after hours and stapled twice. */
export function handsBook(o?: Options): Mesh {
  const open = Number(o?.open ?? 0) > 0.5, w = 148, h = 210, parts: Mesh[] = [], blue = recolor(S.carbon, 0x3a5a9c);
  const staples = (k: Shop, x: number, z: number, back: boolean) => { k.paint(S.nickel); for (const y of [-52, 52]) k.wire(back ? [[x + 0.6, y - 5.6, z - 0.8], [x, y - 5.6, z], [x, y + 5.6, z], [x + 0.6, y + 5.6, z - 0.8]] : [[x, y - 5.4, z - 0.4], [x, y - 1, z + 0.9], [x, y + 1, z + 0.9], [x, y + 5.4, z - 0.4]], 0.45, 4); };
  if (!open) {
    const n = 7, page = (i: number, art?: (k: Shop) => void) => {
      const k = new Shop(60 + i), lift = i === 0 ? 0.16 : 0.1 - i * 0.012, z = -i * 0.62, x = i && i < n - 1 ? 0.9 - Math.abs(i - 3) * 0.3 : 0; k.paint(i && i < n - 1 ? S.white : S.page).paper(cuts(0, w + x, 7), [-h / 2, h / 2], { back: S.white }); art?.(k);
      if (!i) k.anchor('grip', w - 10, -h * 0.24, 0).anchor('grip2', 14, -h * 0.24, 0);
      const c = curl(s => 0.02 + lift * ease(26, w, s) - 0.5 * ease(9, 0, s) * (i < n / 2 ? -1 : 0.2), -1, w + 2); return k.finish({ part: true, crease: 30, bend: p => { const v = c(p); return [v[0], v[1], v[2] + z]; } });
    };
    parts.push(page(0, k => {
      toner(k, w - 13, h - 15, w / 2 + 1, 0, 0.05);
      // Two hands, one of them with a bill.
      k.push().move(w * 0.5, 30, 0).roll(0.12).size(0.74); copied(k, BILL, { z: 0.22 }); k.pop(); k.push().move(w * 0.42, -38, 0).roll(-0.08).size(0.6); copied(k, WALK, { z: 0.14 }); k.pop();
      label(k, 'HANDS', w * 0.52, 85, 11, 0.025, { ...TAPE, c: 0x35363a });
      thumb(k, w - 13, -72, 1.05, 0.5, blue, 0.5); thumb(k, w - 20, -58, 0.9, 0.95, blue, 0.5); thumb(k, 15, -84, 1, -0.4, blue, 0.5);
    }));
    for (let i = 1; i < n; i++) parts.push(page(i));
    const s = new Shop(68); s.paint(S.page).drape(5, 1, (u, v) => { const a = mix(Math.PI / 2, Math.PI * 1.5, u); return [Math.cos(a) * 1.6 + 0.1, mix(h / 2, -h / 2, v), -2 + Math.sin(a) * 2.2]; }); staples(s, -1.7, -2, true); parts.push(s.finish({ part: true }));
    return held(gather(parts, { shade: 0.6, cell: 3 }));
  }
  const f = (z: number, k0: number) => { const c = curl(s => Math.sign(s) * (0.62 * Math.exp(-Math.abs(s) / 15) - k0 * ease(40, w, Math.abs(s))), -w - 3, w + 3); return (p: V3): V3 => { const v = c(p); return [v[0], v[1], v[2] + z]; }; };
  const k = new Shop(61); k.paint(S.white).paper([-w, -104, -60, -32, -16, -7, -2, 0, 2, 7, 16, 32, 60, 104, w], [-h / 2, h / 2], { back: S.white });
  toner(k, w - 16, h * 0.62, -w / 2 - 1, 30, 0.05); toner(k, w - 16, h * 0.62, w / 2 + 1, 30, 0.05);
  k.push().move(-w / 2 + 2, 22, 0).roll(0.05).size(0.56); copied(k, { ...FLAT, fingers: FLAT.fingers.map((q, i) => i === 1 ? { ...q, path: q.path.slice(0, 2) } : { ...q, ring: i === 2 }) }, { z: 0.14 }); k.pop();
  // Somebody small wanted a go, so it's two people.
  k.push().move(w / 2 - 14, 14, 0).roll(0.2).size(-0.56, 0.56, 1); copied(k, FLAT, { z: 0.14 }); k.pop(); k.push().move(w / 2 + 36, 6, 0).roll(-0.34).size(0.33); copied(k, { ...FLAT, fingers: FLAT.fingers.map((q, i) => ({ ...q, plaster: i === 1 })) }, { z: 0.4 }); k.pop();
  k.paint(S.ink); for (const x of [-w + 16, 17]) for (let i = 0; i < 5; i++) k.words(x, -46 - i * 7.6, i === 4 ? 62 : w - 34, 1.7);
  k.paint(S.grey).text('14', 4.4, -w + 18, -h / 2 + 8, { weight: 0.5 }).text('15', 4.4, w - 18, -h / 2 + 8, { weight: 0.5 });
  thumb(k, -w + 10, -78, 1.05, -0.5, blue, 0.16); thumb(k, w - 11, -70, 1.1, 0.4, blue, 0.16); thumb(k, w - 14, -88, 0.62, 0.7, blue, 0.18); staples(k, 0, 0.1, false);
  k.anchor('grip', w - 10, -h * 0.24, 0).anchor('grip2', -w + 10, -h * 0.24, 0); parts.push(k.finish({ part: true, crease: 26, bend: f(0, 0.16) }));
  for (let i = 1; i < 4; i++) { const q = new Shop(70 + i); q.paint(i === 3 ? S.page : S.white).paper(cuts(-w - i * 0.8, w + i * 0.8, 10, [0], 0.8), [-h / 2, h / 2], { back: i === 3 ? S.page : S.white }); parts.push(q.finish({ part: true, crease: 26, bend: f(-0.8 * i, 0.16 + i * 0.035) })); }
  return held(gather(parts, { shade: 0.55, cell: 4 }));
}

/** Nell's. Pencil strokes, in fives. One of them has been rubbed out. */
export function tally(o?: Options): Mesh {
  const count = clamp(Math.round(Number(o?.count ?? 63)), 0, 999), open = Number(o?.open ?? 1) > 0.5, w = 88, h = 132, cover: Paint = { c: 0x2b3236, m: 0, vary: 0.05 }, band: Paint = { c: 0x4f7fa8, m: 0, vary: 0.03 };
  const swell = (p: V3) => 0.5 * Math.sin(p[1] * 0.12 + p[0] * 0.03) * ease(8, w, Math.abs(p[0]));                   // it has been overboard
  if (!open) {
    const k = new Shop(41); k.paint(cover).plate(oblong(w + 3, h + 4, 7, 3), 1.3, { z: 4.6, bevel: 0.4 }).plate(oblong(w + 3, h + 4, 7, 3), 1.3, { z: -5.9, bevel: 0.4 });
    k.paint(cover).loft([-h / 2 - 1, h / 2 + 1].map(y => arc(5.9, Math.PI / 2, Math.PI * 1.5, 6).map(([a, b]): V3 => [a * 0.6 - w / 2 + 2, y, b]).reverse()), { open: true, both: true });
    for (let i = 0; i < 9; i++) { k.paint(i % 2 ? S.page : S.old); const z = -4.4 + i * 1; k.plate(oblong(w - 1 + k.rand(), h - 2 + k.rand(), 5, 2, 0.4), 0.95, { z, lift: p => [p[0], p[1], p[2] + swell(p) * 0.5] }); }
    // Made for keeping crabs' claws shut.
    k.paint(band).loft([[-w / 2 - 4, 0], [-w / 2 - 2, 6.6], [w / 2 + 2, 6.6], [w / 2 + 9, 4], [w / 2 + 10.2, 0], [w / 2 + 9, -4], [w / 2 + 2, -6.6], [-w / 2 - 2, -6.6], [-w / 2 - 4, 0]].map(([x, z]): V3[] => [[x, 26, z], [x * 1.004, 26, z * 1.17], [x * 1.004, 15, z * 1.17], [x, 15, z]]));
    pencilIn(k, [w / 2 + 5.6, 46, 0], [w / 2 + 5.2, -34, 0], 3.1, { c: 0x4f6a4a, stub: true }); k.anchor('grip', w / 2 - 12, -h * 0.2, 0).anchor('grip2', -w / 2 + 12, -h * 0.2, 0); return held(k.finish({ shade: 0.7 }));
  }
  const rise = (x: number) => 4.4 * (1 - Math.exp(-Math.abs(x) / 7)) - 1.5 * ease(40, w, Math.abs(x)), place = (p: V3): V3 => [p[0], p[1], p[2] + rise(p[0]) + swell(p) * 0.6];
  const k = new Shop(42); k.paint(S.page).paper(cuts(-w, w, 10, [0], 0.8), [-h / 2, -h / 4, 0, h / 4, h / 2], { back: S.page }); k.paint(recolor(S.sky, 0xc9cfc6)); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.ink([[s < 0 ? -w + 4 : 4, 47 - i * 12.6], [s < 0 ? -4 : w - 4, 47 - i * 12.6]], 0.22, { z: 0.05, step: 99 });
  const per = 4, rows = 8, page = per * rows * 5, from = Math.max(0, Math.ceil(count / (page * 2) - 1)) * page * 2, left = Math.min(page, count - from), right = Math.max(0, count - from - page);
  k.paint(S.pencil); fives(k, left, -w + 11, 48.4, w - 16, 9.4, 0.72, per); fives(k, right, 11, 48.4, w - 16, 9.4, 0.72, per);
  // One that turned out to be wrong.
  const last = count - from, g = Math.floor(last / 5), n = last % 5, sx = (last < page ? -w + 11 : 11) + ((last < page ? g : g - page / 5) % per) * (w - 16) / per + n * (w - 16) / per * 0.17, sy = 48.4 - Math.floor((last < page ? g : g - page / 5) / per) * 9.4 * 1.55;
  if (count > 0 && last < page * 2) { k.paint(recolor(S.page, 0xd3c6ab)).fill(oval(3.2, 6.6, 9, sx + 0.8, sy + 4.6), 0.07).paint(recolor(S.page, 0xbcb1a0)).ink([[sx + 0.4, sy + 9], [sx + 0.2, sy + 0.8]], 0.6, { z: 0.1, soft: 0.5 }); }
  thumb(k, w - 9, -h / 2 + 15, 0.95, 0.5, recolor(S.grey, 0xa09484), 0.12); k.paint(recolor(S.stain, 0xd9c7a2)).ink(curve([[-w + 1, -50], [-w + 20, -58], [-w + 46, -55], [-20, -62], [-6, -64]], 4), 0.6, { z: 0.08, soft: 0.5 });
  k.anchor('grip', w - 9, -h * 0.2, 0).anchor('grip2', -w + 9, -h * 0.2, 0).anchor('tip', sx, sy + 5, 0.4);
  const a = k.finish({ part: true, crease: 26, bend: place }), b = new Shop(43); b.paint(cover).plate(oblong(w * 2 + 5, h + 4, 7, 3), 1.4, { z: -3.4, bevel: 0.4 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { b.paint(i % 2 ? S.page : S.old); const z0 = -2 + i * 1.35, z1 = z0 + 1.35; b.drape(6, 1, (u, v) => { const x = s * mix(1, w - 0.6 + (i % 2), u), t = (v ? z1 : z0) + 2, y = -h / 2 + 0.3 + (i % 2) * 0.5; return [x, y, -2 + t / 5.4 * (rise(x) + 2 + swell([x, y, 0]) * 0.6)]; }, { both: true }).drape(4, 1, (u, v) => { const y = mix(-h / 2 + 0.4, h / 2 - 0.4, u), t = (v ? z1 : z0) + 2, x = s * (w - 0.4 + (i % 2)); return [x, y, -2 + t / 5.4 * (rise(x) + 2 + swell([x, y, 0]) * 0.6)]; }, { both: true }); }
  pencilIn(b, [-2, 30, 5.2], [1.5, -52, 4.4], 3.1, { c: 0x4f6a4a, stub: true }); return held(gather([a, b.finish({ part: true })], { shade: 0.6, cell: 2.4 }));
}

/** Boards, a block of pages and a spine, shut. */
function shut(k: Shop, w: number, h: number, t: number, o: { cover: Paint; spine: Paint; pages: Paint; corner?: number }) {
  const b = 2.4, r = o.corner ?? 2; k.paint(o.cover).plate(oblong(w, h, r, 2, 1), b, { z: t / 2 - b, bevel: 0.7 }).plate(oblong(w, h, r, 2, 1), b, { z: -t / 2, bevel: 0.7 });
  k.paint(o.spine).loft([-h / 2 + 0.4, h / 2 - 0.4].map(y => [[14, t / 2 + 0.25], [5, t / 2 + 0.25], [2.4, t / 2 - 1], [-1.6, t * 0.36], [-2.6, 0], [-1.6, -t * 0.36], [2.4, -t / 2 + 1], [5, -t / 2 - 0.25], [14, -t / 2 - 0.25]].map(([a, c]): V3 => [-w / 2 + a - 1, y, c])), { open: true, both: true });
  const W = w - 5, H = h - 7, z = t / 2 - b, edge = (x: number, y: number) => [[-w / 2 + 3, -H / 2], [x, -H / 2], [x - 1.4, 0], [x, H / 2], [-w / 2 + 3, H / 2]].map(([a, c]): V3 => [a, c, y]), n = Math.max(3, Math.round(t / 3)); for (let i = 0; i < n; i++) { k.paint(i % 2 ? o.pages : recolor(o.pages, 0xd3c4a2)); k.loft([edge(W / 2 - (i % 2) * 0.5, mix(-z, z, i / n)), edge(W / 2 - (i % 2) * 0.5, mix(-z, z, (i + 1) / n))]); }
}
/** Boards laid open with a mound of pages either side. Returns where a point on the page goes. */
function laid(k: Shop, w: number, h: number, t: number, o: { cover: Paint; pages: Paint; left?: number }): (p: V3) => V3 {
  const L = o.left ?? 0.5, tall = (x: number) => { const s = Math.abs(x), full = (x < 0 ? L : 1 - L) * t * 2; return full * 0.5 + (full * 0.5 + 2.2) * (1 - Math.exp(-s / 9)) * (1 - 0.1 * ease(w * 0.4, w, s)); }, place = (p: V3): V3 => [p[0], p[1], p[2] + tall(p[0])];
  k.paint(o.cover); for (const s of [-1, 1]) k.plate(oblong(w + 1, h, 2, 2, s * (w / 2 + 2.5)), 2.4, { z: -2.4, bevel: 0.7 }); k.plate([[-6, -h / 2 + 0.5], [6, -h / 2 + 0.5], [6, h / 2 - 0.5], [-6, h / 2 - 0.5]], 1.4, { z: -2.3 });
  const W = w - 3, H = h / 2 - 3.5, n = Math.max(2, Math.round(t / 2.4)); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { k.paint(i % 2 ? o.pages : recolor(o.pages, 0xd3c4a2)); const a = i / n, b = (i + 1) / n; for (const e of [-1, 1]) k.drape(7, 1, (u, v) => { const x = s * mix(0.4, W, u); return [x, e * (H - (i % 2) * 0.4), tall(x) * (v ? b : a)]; }, { inside: s * e > 0 }); k.drape(1, 1, (u, v) => { const x = s * (W - (i % 2) * 0.5); return [x, mix(-H, H, u), tall(x) * (v ? b : a)]; }, { inside: s < 0 }); }
  return place;
}

/** Read every night for four years, some of it aloud. */
export function busBook(o?: Options): Mesh {
  const open = Number(o?.open ?? 0) > 0.5, w = 206, h = 214, sky: Paint = recolor(S.page, 0x4f7f93), sun: Paint = recolor(S.page, 0xe9b04a), plum: Paint = recolor(S.page, 0x54465e), body: Paint = recolor(S.page, 0xd9a03c), hill: Paint = recolor(S.page, 0x587a52), road: Paint = recolor(S.page, 0x4b4c56), lit: Paint = recolor(S.page, 0xf6e8bd), faces = [0x7a5236, 0xd8c8ae, 0x8a8f96, 0xb5653f];
  const wax = (k: Shop, p: V2[], c: number, z = 0.5) => k.paint(recolor(S.crayon, c)).ink(p, 1.9, { soft: 0.4, z });
  if (!open) {
    const k = new Shop(44), t = 13, Z = t / 2; shut(k, w, h, t, { cover: sky, spine: plum, pages: S.page, corner: 5 });
    k.push().move(0, 0, Z); k.paint(sky).fill([[-w / 2 + 13, -h / 2 + 1], [w / 2 - 1, -h / 2 + 1], [w / 2 - 1, h / 2 - 1], [-w / 2 + 13, h / 2 - 1]], 0.04, [], { tint: p => blend(0xd9a878, 0x4f7f93, ease(-30, 70, p[1])) }); const L = -w / 2 + 14, R = w / 2 - 1; for (let i = 0; i < 3; i++) k.paint(recolor(S.page, [0x6f9096, 0x93a094, 0xb7a58a][i])).fill([[L, -40], [R, -40], [R, 62 - i * 26], [L, 78 - i * 30]], 0.045 + i * 0.004); k.paint(hill).fill([[L, -40], ...curve([[L, -28], [-46, -4], [0, -20], [52, 6], [R, -14]], 4), [R, -40]], 0.06); k.paint(road).fill([[L, -h / 2 + 2], [R - 1, -h / 2 + 2], [R, -40], [L, -40]], 0.08); k.paint(lit); for (let i = 0; i < 5; i++) k.fill([[L + 6 + i * 38, -85], [L + 24 + i * 38, -85], [L + 25 + i * 38, -81], [L + 7 + i * 38, -81]], 0.12);
    k.paint(sun).fill(circle(17, 18, w / 2 - 38, 66), 0.07); bus(k, 5, -74, 158, { body, glass: recolor(S.page, 0x2f4d5c), tyre: recolor(S.page, 0x23242a), trim: recolor(S.page, 0xf0e2ba), faces, z: 0.16 });
    // Ears, so there's no doubt.
    const u = 158 / 100, fx = (i: number) => 5 + (-39 + i * 17.4) * u, fy = -74 + 31.6 * u; k.paint(recolor(S.page, faces[0])).fill(circle(3, 7, fx(0) - 5, fy + 6.4), 0.31).fill(circle(3, 7, fx(0) + 5, fy + 6.4), 0.31); k.paint(recolor(S.page, faces[1])).fill(oval(1.9, 5.4, 8, fx(1) - 3, fy + 8.6), 0.31).fill(oval(1.9, 5.4, 8, fx(1) + 3, fy + 8.6), 0.31); k.paint(recolor(S.page, 0x55585e)).fill([[fx(2) + 3, fy + 2], [fx(2) + 14, fy - 1], [fx(2) + 3, fy - 2]], 0.33); k.paint(recolor(S.page, faces[3])).fill([[fx(3) - 6.6, fy + 3], [fx(3) - 1, fy + 5], [fx(3) - 5, fy + 10]], 0.31).fill([[fx(3) + 1, fy + 5], [fx(3) + 6.6, fy + 3], [fx(3) + 5, fy + 10]], 0.31); k.paint(S.ink); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.fill(circle(0.85, 6, fx(i) + s * 2.3, fy + 1.4), 0.36);
    k.paint(lit).text('THE BUS', 27, -5, 46, { weight: 5.4, hand: 0.05, z: 0.14 });
    // Added later, in crayon, by the owner.
    wax(k, curve([[-34, 1], [-38, 9], [-28, 15], [-18, 12], [-17, 4]], 3), 0xb84a6a); wax(k, curve([[-18, 11], [-10, 17], [-13, 27], [-6, 31]], 3), 0xb84a6a); wax(k, [[-6, 31], [7, 27]], 0xb84a6a); wax(k, [[-31, 3], [-32, -2.5]], 0xb84a6a); wax(k, [[-22, 3], [-22, -2.5]], 0xb84a6a);
    // The corners have been in at least two mouths.
    k.paint(recolor(S.card, 0xb39d78)).fill([[w / 2 - 0.6, -h / 2 + 15], [w / 2 - 6, -h / 2 + 9], [w / 2 - 9, -h / 2 + 5], [w / 2 - 17, -h / 2 + 0.6], [w / 2 - 3, -h / 2 + 0.7], [w / 2 - 0.7, -h / 2 + 3]], 0.4).fill([[w / 2 - 0.6, h / 2 - 11], [w / 2 - 0.7, h / 2 - 3], [w / 2 - 3, h / 2 - 0.7], [w / 2 - 12, h / 2 - 0.6], [w / 2 - 7, h / 2 - 5]], 0.4);
    k.pop(); k.anchor('grip', w / 2 - 12, -h * 0.2, 0).anchor('grip2', -w / 2 + 12, -h * 0.2, 0); return held(k.finish({ shade: 0.6 }));
  }
  const b = new Shop(45), place = laid(b, w, h, 6, { cover: sky, pages: S.page }), W = w - 3.4, H = h / 2 - 3.6, k = new Shop(46); k.paint(recolor(S.page, 0x3d5a70)).paper(cuts(-W, W, 14, [0], 1), [-H, 0, H], { back: S.page });
  k.paint(recolor(S.page, 0x46657a)).fill(circle(46, 24, -118, 44), 0.04); k.paint(recolor(S.page, 0xf1e6c4)).fill(circle(24, 20, -118, 44), 0.06); k.paint(recolor(S.page, 0x3d5a70)).fill(circle(20, 18, -108, 50), 0.08); k.paint(lit); for (let i = 0; i < 20; i++) k.fill(circle(0.7 + k.rand(), 5, (k.rand() - 0.5) * 2 * W * 0.95, 30 + k.rand() * (H - 34)), 0.05);
  k.paint(recolor(S.page, 0x2f4a4a)).fill([[-W, -52], ...curve([[-W, -10], [-130, 12], [-60, -14], [10, 10], [90, -12], [150, 6], [W, -8]], 5), [W, -52]], 0.07); k.paint(road).fill([[-W, -66], [W, -66], [W, -36], [-W, -36]], 0.1); k.paint(S.page).fill([[-W, -H], [W, -H], [W, -66], [-W, -66]], 0.1);
  bus(k, -18, -58, 150, { body, glass: lit, tyre: recolor(S.page, 0x1f2026), trim: recolor(S.page, 0xf0e2ba), faces, z: 0.18 }); k.paint({ ...lit, c: 0xe9d9a0 }).fill([[57, -40], [128, -56], [128, -34], [57, -30]], 0.15);
  // Somebody with a suitcase, running.
  k.paint(recolor(S.page, 0x8a8f96)).fill(oval(9, 13, 12, 150, -34), 0.2).fill(circle(7, 11, 144, -16), 0.21); k.paint(recolor(S.page, 0xd98a3a)).fill([[138, -15], [130, -18], [138, -19]], 0.22); k.paint(S.ink).fill(circle(1.2, 6, 142, -14), 0.24); k.paint(recolor(S.page, 0xd98a3a)).ink([[146, -46], [138, -55]], 2.2, { z: 0.2 }).ink([[154, -46], [162, -52]], 2.2, { z: 0.2 }); k.paint(recolor(S.page, 0x7a4b32)).fill(oblong(17, 13, 2, 1, 170, -38), 0.22).ink([[165, -31], [168, -27], [173, -27], [175, -31]], 1.3, { z: 0.22 });
  k.paint(S.ink); for (const x of [-W + 22, 24]) for (let i = 0; i < 2; i++) k.words(x, -79 - i * 11, i ? 92 : 148, 3.6, { z: 0.14 });
  wax(k, curve([[-34, 14], [-38, 22], [-28, 28], [-18, 25], [-17, 17]], 3), 0xc86a86, 0.4); wax(k, curve([[-18, 24], [-10, 30], [-13, 40], [-6, 44]], 3), 0xc86a86, 0.4); wax(k, [[-6, 44], [7, 40]], 0xc86a86, 0.4); wax(k, [[-31, 16], [-32, 10.5]], 0xc86a86, 0.4); wax(k, [[-22, 16], [-22, 10.5]], 0xc86a86, 0.4);
  k.paint({ ...S.stain, c: 0xe2cf94 }).fill([[-7, 60], [7, 61], [7, H - 0.5], [-7, H - 0.5]], 0.3); k.anchor('grip', W - 10, -h * 0.22, 0).anchor('grip2', -W + 10, -h * 0.22, 0);
  return held(gather([b.finish({ part: true }), k.finish({ part: true, crease: 26, bend: place })], { shade: 0.6, cell: 4 }));
}

/** The one the works has always kept. Aeroplane tape where the spine went. */
export function ledger(o?: Options): Mesh {
  const open = Number(o?.open ?? 0) > 0.5, w = 212, h = 318, cloth: Paint = { c: 0x3d5644, m: 5, vary: 0.03 }, hide: Paint = { c: 0x6a4a34, m: 0, vary: 0.05 }, foil: Paint = { ...S.bright, c: 0xbfc4c2 };
  if (!open) {
    const k = new Shop(47), t = 38, Z = t / 2; shut(k, w, h, t, { cover: cloth, spine: hide, pages: S.page, corner: 3 });
    for (const s of [-1, 1]) { k.paint(hide).fill([[w / 2 + 1.2, s * (h / 2 + 0.2)], [w / 2 + 1.2, s * (h / 2 - 36)], [w / 2 - 35, s * (h / 2 + 0.2)]], Z + 0.25); }
    k.paint(hide).fill([[-w / 2, -h / 2 + 0.3], [-w / 2 + 42, -h / 2 + 0.3], [-w / 2 + 42, h / 2 - 0.3], [-w / 2, h / 2 - 0.3]], Z + 0.2); k.paint(S.brass).ink([[-w / 2 + 40, -h / 2 + 2], [-w / 2 + 40, h / 2 - 2]], 0.7, { z: Z + 0.35, step: 99 });
    k.paint(S.page).fill(oblong(88, 54, 5, 2, 24, 62), Z + 0.3); k.paint(S.crimson).ink(oblong(82, 48, 4, 2, 24, 62), 0.8, { closed: true, z: Z + 0.4 }); k.paint(S.ink).scrawl(-6, 68, 58, 9, 1, { z: Z + 0.4 }).text('41', 17, 26, 43, { weight: 1.5, hand: 0.08, z: Z + 0.4 });
    // Riveters mend books the way they mend wings.
    k.paint(foil).loft([[-h / 2 - 1, 0], [-h / 2 + 64, 0]].map(([y]) => [[34, t / 2 + 0.6], [5, t / 2 + 0.6], [2, t / 2 - 0.8], [-2.2, t * 0.36], [-3.2, 0], [-2.2, -t * 0.36], [2, -t / 2 + 0.8], [5, -t / 2 - 0.6], [34, -t / 2 - 0.6]].map(([a, c]): V3 => [-w / 2 + a - 1, y, c])), { open: true, both: true });
    const tag = [0xc7a24a, 0x8fa0bd, 0xc98d7a, 0xc7a24a, 0xa9b58a, 0xc98d7a]; tag.forEach((c, i) => { k.paint(recolor(S.page, c)); const y = 118 - i * 34 - (i % 2) * 6, z = 10 - i * 4; k.push().move(w / 2 - 6, y, z).paper([0, 8, 16 + (i % 3) * 3], [-6, 6], {}).pop(); });
    k.paint(recolor(S.crimson, 0x6e2230)); k.drape(2, 6, (u, v): V3 => [-w / 2 + 70 + u * 5 + 5 * Math.sin(v * 4), -h / 2 + 5 - v * 46, 3 - v * 6 * v], { both: true });
    mugRing(k, w / 2 - 50, -76, 41, Z + 0.35); k.anchor('grip', w / 2 - 14, -h * 0.16, 0).anchor('grip2', -w / 2 + 14, -h * 0.16, 0); return held(k.finish({ shade: 0.6 }));
  }
  const b = new Shop(48), place = laid(b, w, h, 15, { cover: cloth, pages: S.page, left: 0.62 }), W = w - 3.4, H = h / 2 - 3.6, k = new Shop(49); k.paint(recolor(S.page, 0xe6e3c8)).paper(cuts(-W, W, 12, [0], 1), [-H, 0, H], { back: S.page });
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -W + 10 : 10, x1 = x0 + W - 20, cols = [0.14, 0.58, 0.78, 1]; k.paint(recolor(S.carbonPale, 0x9db2bb)); for (let i = 0; i < 16; i++) k.ink([[x0, 116 - i * 16], [x1, 116 - i * 16]], 0.3, { z: 0.05, step: 99 }); k.paint(recolor(S.crimson, 0xb06a72)); for (const c of cols) k.ink([[mix(x0, x1, c), 128], [mix(x0, x1, c), -H + 8]], 0.35, { z: 0.07, step: 99 }); k.ink([[x0, 118], [x1, 118]], 0.6, { z: 0.07, step: 99 });
    k.paint(S.ink).scrawl(x0 + 4, 124, 62, 8, 0.9); const n = s < 0 ? 14 : 9; for (let i = 0; i < n; i++) { const y = 103 - i * 16, red = i % 5 === 3 || (s > 0 && i > 5); k.paint(i % 7 === 4 ? S.carbon : S.ink); k.text(String(1 + ((i * 7) % 28)), 6, mix(x0, x1, 0.07), y, { weight: 0.7, hand: 0.06 }).scrawl(mix(x0, x1, 0.16), y, 42 + k.rand() * 30, 7, 0.8, { loose: 1.3 }); k.paint(red ? S.crimson : S.ink).text(String(Math.floor(100 + k.rand() * 8900)), 6.4, mix(x0, x1, red ? 0.98 : 0.76), y, { align: 'right', weight: 0.75, hand: 0.05 }); }
  }
  k.anchor('grip', W - 12, -h * 0.2, 0).anchor('grip2', -W + 12, -h * 0.2, 0); return held(gather([b.finish({ part: true }), k.finish({ part: true, crease: 26, bend: place })], { shade: 0.6, cell: 5 }));
}

/** The foreman's. The pencil is on a string because of the last pencil. */
export function clipboard(o?: Options): Mesh {
  const ticks = clamp(Math.round(Number(o?.count ?? 7)), 0, 14), w = 228, h = 318, k = new Shop(50), T = h / 2, board: Paint = { c: 0x6a4d36, m: 13, vary: 0.02 }; k.paint(board).plate(oblong(w, h, 12, 3), 3.4, { z: -3.4, bevel: 0.6, edge: recolor(board, 0x5d3f29) });
  // Three sheets, one of them older than it should be.
  const sheet = (z: number, c: Paint, a: number, lift: number) => { k.push().move(0, -8, 0).roll(a); k.paint(c).drape(3, 6, (u, v): V3 => [mix(-104, 104, u), mix(-146, 139, v), z + lift * (1 - v) ** 3 * (0.4 + u * 0.6)], { both: true }); k.pop(); }; sheet(0.3, S.yellow, 0.03, 2); sheet(0.7, S.white, -0.016, 5);
  const page = (p: V3): V3 => { const v = clamp((p[1] + 146) / 285), u = clamp((p[0] + 104) / 208); return [p[0], p[1], p[2] + 1.1 + 9 * (1 - v) ** 3 * (0.4 + u * 0.6)]; }; k.push().move(0, -8, 0); k.paint(S.white).patch(...grid(3, 8, (u, v) => page([mix(-104, 104, u), mix(-146, 139, v), 0]))); const on = { lift: page }, line = (x0: number, x1: number, y: number, t = 0.35) => k.ink([[x0, y], [x1, y]], t, { z: 0.25, step: 40, ...on });
  k.paint(S.print).text('BAY 4', 11, -94, 108, { align: 'left', weight: 1.6, z: 1.4 }); k.paint(S.ink).words(-30, 116, 118, 1.8, { z: 1.4 }).words(-30, 109, 84, 1.8, { z: 1.4 }); k.paint(S.grey); for (let i = 0; i < 15; i++) line(-94, 94, 98 - i * 15.6);
  for (let i = 0; i < 14; i++) { const y = 87 - i * 15.6; k.paint(S.grey).ink([[-92, y - 1], [-84, y - 1], [-84, y + 7], [-92, y + 7]], 0.5, { closed: true, z: 0.25, ...on }); k.paint(S.ink); wordsOn(k, -76, y + 3, 60 + ((i * 37) % 60), 1.9, page); if (i < ticks) { k.paint(i === 4 ? S.crimson : S.pencil); if (i === 4) k.ink([[-93, y + 8], [-83, y - 2]], 1.3, { z: 0.3, ...on }).ink([[-83, y + 8], [-93, y - 2]], 1.3, { z: 0.3, ...on }); else k.ink([[-92, y + 3], [-89, y - 1], [-81, y + 10]], 1.2, { soft: 0.3, z: 0.3, ...on }); } }
  k.pop();
  // Spring clip.
  k.paint(S.nickel); k.push().move(0, T - 20, 0); k.plate([[-56, -13], [56, -13], [56, 13], [40, 17], [-40, 17], [-56, 13]], 1.3, { z: 1.2, bevel: 0.3 }); k.loft([[-54, 0], [54, 0]].map(([x]) => arc(5.2, -0.4, Math.PI + 0.4, 7, 0, 0).map(([a, b]): V3 => [x, a * 1.5 + 3, b + 3.2])), { open: true, both: true }); k.push().move(0, 10, 7.4).roll(0).plate([[-15, 0], [15, 0], [12, 16], [-12, 16]], 1.2, { z: 0, bevel: 0.3 }).pop(); for (const x of [-34, 34]) k.push().move(x, -5, 2.5).screw(3.4, 'rivet').pop(); k.paint(S.dark).fill(circle(4, 10, 0, 22), 8.75); k.pop();
  // Pencil, knife-sharpened at both ends, and its string.
  pencilIn(k, [w / 2 - 9, 92, 6.4], [w / 2 - 15, -64, 11], 3.6, { c: 0x3f5f86, both: true }); k.paint({ c: 0xd6cdb4, m: 12, vary: 0.05 }).wire(([[36, T - 6, 8], [62, T - 1, 3], [88, T - 16, 3], [102, T - 44, 3], [98, T - 62, 5], [w / 2 - 9, 88, 9.8], [w / 2 - 5, 86, 7], [w / 2 - 9, 84, 3.2], [w / 2 - 13, 86, 7], [w / 2 - 9, 88, 10]] as V3[]), 0.8, 5);
  k.paint(recolor(S.page, 0xd8c79a)).fill([[-w / 2 + 16, -T + 5], [-w / 2 + 76, -T + 6], [-w / 2 + 76, -T + 19], [-w / 2 + 16, -T + 18]], 0.12); k.paint(S.ink).scrawl(-w / 2 + 22, -T + 9, 46, 6.5, 0.9, { z: 0.2 }); k.anchor('grip', -w / 2 + 14, -h * 0.12, 0).anchor('grip2', w / 2 - 8, -h * 0.3, 0).anchor('tip', -86, 87 - ticks * 15.6 - 5, 2); return held(k.finish({ shade: 0.6, crease: 40 }));
}
const grid = (nu: number, nv: number, f: (u: number, v: number) => V3): [V3[], V2[], number[]] => { const p: V3[] = [], t: V2[] = [], q: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(f(i / nu, j / nv)); t.push([i, j]); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; q.push(a, a + 1, b + 1, a, b + 1, b); } return [p, t, q]; };
const wordsOn = (k: Shop, x: number, y: number, w: number, h: number, lift: (p: V3) => V3) => { let u = x; while (u < x + w - h) { const l = Math.min(x + w - u, h * (1.4 + k.rand() * 4)); k.ink([[u, y], [u + l, y]], h, { z: 0.25, step: 30, lift }); u += l + h * 0.9; } };
