// Loose paper. Each sheet is printed and scribbled on while it is flat, then
// folded the way its owner folds things. Pages face +Z with their top at +Y;
// to put one down, lay it on its back.
import type { Options } from '../pieces/index.ts';
import { FLAT, bus, copied, fives, flamingo, knee, mugRing, oops, pecking, sketch, thumb, toner, wader } from './art.ts';
import { S, recolor } from './stuff.ts';
import { Shop, blend, circle, clamp, curl, curve, cuts, ease, gather, held, oblong, type Mesh, type V2, type V3 } from './shop.ts';

const int = (o: Options | undefined, k: string, d: number, lo = 0, hi = 99) => clamp(Math.round(Number(o?.[k] ?? d)), lo, hi);
const line = (k: Shop, x0: number, y: number, x1: number, w = 0.28, z = 0.1) => k.ink([[x0, y], [x1, y]], w, { z, step: 14 });

/** Ruth's ticket strip. One round hole for everybody she is waiting on. */
export function strip(o?: Options): Mesh {
  const holes = int(o, 'holes', 3, 0, 10), W = 26, cell = 14.4, x0 = 15, k = new Shop(20), r = 4.1, tint = (p: V3) => p[0] > x0 + 10 * cell - 2 ? 0xdcc79c : undefined;
  k.paint(S.buff).paper([-8, 0, 8, x0], [-W / 2, 0, W / 2], { back: S.page });
  for (let i = 0; i < 10; i++) {
    const a = x0 + i * cell, c = a + cell / 2, box: V2[] = [[a, -W / 2], [c, -W / 2], [a + cell, -W / 2], [a + cell, W / 2], [c, W / 2], [a, W / 2]];
    if (i < holes) { const hole = circle(r, 13, c + (k.rand() - 0.5) * 1.1, -1.4 + (k.rand() - 0.5) * 1.2); k.paint(S.buff).fill(box, 0, [hole]).paint(S.page).fill(box, 0, [hole], { inside: true }); k.paint(S.white).ink(hole, 0.45, { closed: true, z: 0.08 }); }
    else { k.paint(S.buff).paper([a, c, a + cell], [-W / 2, 0, W / 2], { back: S.page, tint }); k.paint(S.print).text(String(i + 1), 7.6, c, -5, { weight: 1.15 }); }
    k.paint(S.print); if (i) k.ink([[a, -W / 2 + 1.5], [a, W / 2 - 1.5]], 0.35, { z: 0.09, step: 4 });
    k.words(c - 4.6, 7.8, 9.2, 0.8);
  }
  // Torn off the pad in a hurry.
  k.paint(S.buff); const e = x0 + 10 * cell; for (let i = 0; i < 6; i++) { const y = -W / 2 + i * W / 6; k.fill([[e, y], [e + 1.2 + k.rand() * 2.6, y + W / 12], [e, y + W / 6]], 0); }
  k.paint(S.print).fill([[-8, W / 2], [-8, -W / 2], [x0 - 1.2, -W / 2], [x0 - 1.2, W / 2]], 0.06); bus(k, 3, -8.6, 18, { body: S.buff, glass: S.print, tyre: S.buff, z: 0.12 }); k.paint(S.buff).text('STATION', 3, 3, 7.4, { weight: 0.55 }).text('BUS', 3, 3, 2.8, { weight: 0.55 });
  // Under her thumb, a sum. She would like it to come to a thousand.
  k.push().turn(Math.PI).paint(S.pencil); ['355', '205', '435', '995'].forEach((t, i) => k.text(t, 4.2, -3.6, 6.4 - i * 5.5 - (i === 3 ? 0.8 : 0), { hand: 0.14, weight: 0.6 })); k.ink([[-11.4, -5.8], [4.6, -5.3]], 0.5).ink([[-10.4, -12], [3.4, -11.5]], 0.45).pop();
  k.anchor('grip2', 0.8 * (x0 + 10 * cell), 0, 30).anchor('tip', x0 + holes * cell + cell / 2, 0, 0);
  return k.finish({ bend: curl(s => 0.08 + 1.15 * ease(20, 185, s) ** 1.3 - 0.16 * ease(40, -10, s), -10, 165), shade: 0.35, crease: 30 });
}

/** The back of a work order, with the front of it showing through a bit. */
function ghosts(k: Shop, x: number, y: number, w: number, h: number) { k.paint(S.ghost); for (let v = y + h - 12; v > y + 8; v -= 9.5) k.ink([[x + 7, v], [x + w - 7, v]], 0.5, { z: 0.05, step: 14 }); for (const u of [0.16, 0.72, 0.87]) k.ink([[x + w * u, y + 9], [x + w * u, y + h - 12]], 0.4, { z: 0.05, step: 30 }); }
/** What Kit made on the launch when he should have been looking at the river. */
export function sketchbook(o?: Options): Mesh {
  const open = Number(o?.open ?? 0) > 0.5, w = 92, h = 122, k = new Shop(21), art = (x: number, y: number, s: number, d: typeof flamingo) => { k.paint(S.pencil); sketch(k, x, y, s, 0.72, d); };
  const crumple = (p: V3): V3 => [p[0], p[1], p[2] + 0.5 * Math.sin(p[0] * 0.07 + p[1] * 0.11) + 0.35 * Math.sin(p[1] * 0.19 - p[0] * 0.05)];
  if (open) {
    k.paint(S.page).paper(cuts(-w, w, 14, [0], 1), cuts(-h / 2, h / 2, 6, [0], 1), { back: S.page });
    k.paint(S.crease).ink([[-w, 0.2], [0, -0.2], [w, 0.1]], 0.55, { z: 0.06, step: 14 });
    art(-w + 9, 5, 52, flamingo); art(-w + 28, -h / 2 + 7, 52, oops); art(8, 5, 53, knee(S.crimson)); art(26, -h / 2 + 6, 58, pecking(S.crimson));
    k.paint(S.soft); for (const [n, x, y] of [['1', -w + 7, 51], ['2', -w + 12, -10], ['3', 9, 51], ['4', 13, -10]] as const) k.text(n, 5, x, y, { weight: 0.6, hand: 0.1 });
    thumb(k, w - 11, -h / 2 + 12, 0.95, -0.5, recolor(S.grey, 0x9a8f7e));
    const a = curl(s => Math.sign(s) * (0.4 * Math.exp(-Math.abs(s) / 26) - 0.1 * ease(50, 92, Math.abs(s))), -w - 2, w + 2); k.anchor('grip', w - 9, -h * 0.22, 0).anchor('grip2', -w + 9, -h * 0.22, 0); const top = k.finish({ part: true, crease: 24, bend: p => a(crumple(p)) });
    const u = new Shop(22); u.paint(S.page).paper(cuts(-w - 1.6, w + 0.8, 10, [0], 1), [-h / 2 - 1, 0, h / 2 - 0.6], { back: S.page, z: -1.1 }); const under = u.finish({ part: true, crease: 24, bend: a });
    return held(gather([top, under], { shade: 0.5 }));
  }
  // Shut: one sheet folded, and folded again.
  const leaf = (seed: number, z: number, r: number, cover: boolean, lift: number): Mesh => {
    const q = new Shop(seed); q.paint(S.page).paper(cuts(-w, w, 10, [0], 1.4), cuts(-h / 2, h / 2, 5, [], 1), { back: S.page });
    if (cover) {
      ghosts(q, -w, -h / 2, w - 4, h);
      q.paint(S.pencil).text('HOW', 13, w / 2, 33, { hand: 0.07, weight: 1.5 }).text('HE GOES', 11.5, w / 2, 16, { hand: 0.07, weight: 1.45 }); q.ink(curve([[17, 10.6], [40, 12], [60, 10.4], [78, 11.6]], 3), 0.9, { soft: 0.4 }); q.ink(curve([[24, 8.4], [50, 9.4], [70, 8.6]], 3), 0.7, { soft: 0.4 });
      sketch(q, w / 2 - 22, -h / 2 + 8, 48, 0.8, wader); q.paint(S.pencil); thumb(q, w - 12, -h / 2 + 15, 1, -0.45, recolor(S.grey, 0x9a8f7e));
      q.paint(S.crease).ink([[1, 0.3], [w, -0.2]], 0.5, { z: 0.06, step: 14 });
    }
    if (cover) q.anchor('grip', w - 9, -h * 0.2, 0).anchor('grip2', w * 0.5, h / 2 - 6, 0);
    const c = curl(s => Math.PI * ease(r, -r, s) + (s > 0 ? 0.04 + lift * ease(20, w, s) : -0.03), -w - 1, w + 1);
    return q.finish({ part: true, crease: 34, bend: p => { const v = c(crumple(p)); return [v[0] - w / 2 + (cover ? 0 : 0.9), v[1], v[2] + z]; } });
  };
  return held(gather([leaf(23, 0, 1.6, true, 0.12), leaf(24, -0.55, 0.8, false, 0.05)], { shade: 0.5 }));
}

/** The same form for thirty years. Kit fills it in, somebody else circles things. */
export function workOrder(o?: Options): Mesh {
  const his = o?.state === 'his', signed = his || o?.state === 'signed', three = signed || o?.state === 'three', pages = three ? 1 : int(o, 'pages', 3, 1, 4), mark = three ? 0 : int(o, 'line', 5, 0, 9), rows = three ? 5 : 9, w = 150, h = 208, k = new Shop(26), L = -w / 2 + 9, R = w / 2 - 9, T = h / 2;
  const sheet = (q: Shop, c = S.white) => q.paint(c).paper([-w / 2, -10, w / 2], cuts(-h / 2, h / 2, 8), { back: c });
  sheet(k); k.anchor('grip', w / 2 - 9, -h * 0.2, 0).anchor('grip2', -w / 2 + 9, -h * 0.2, 0);
  k.paint(S.print).fill([[-w / 2 + 6, T - 6], [-w / 2 + 6, T - 21], [w / 2 - 6, T - 21], [w / 2 - 6, T - 6]], 0.06); k.paint(S.white).text('BELLWETHER AIR WORKS', 5.6, L + 2, T - 16.4, { align: 'left', weight: 0.95 });
  k.paint(S.print).text('WORK ORDER', 6.6, L, T - 32, { align: 'left', weight: 0.9 }); k.paint(recolor(S.crimson, 0x7d2a48)).text(String(o?.no ?? 4417), 8, R, T - 33, { align: 'right', weight: 1.1, hand: 0.04 });
  k.paint(S.print); for (const [x, y, u] of [[L, T - 44, 62], [L + 70, T - 44, 62], [L, T - 54, 132]] as const) { k.words(x, y + 0.6, 12, 1.1); line(k, x + 14, y - 1, x + u, 0.3); } k.paint(S.carbon).scrawl(L + 16, T - 44, 40, 4).scrawl(L + 86, T - 44, 34, 4).scrawl(L + 16, T - 54, 88, 4.2);
  const top = T - 62, row = 11, cols = [L, L + 13, L + 96, L + 114, R]; k.paint(recolor(S.print, 0x9dbab0)).fill([[L, top], [L, top - 8], [R, top - 8], [R, top]], 0.05); k.paint(S.print); cols.slice(0, 4).forEach((x, i) => k.words(x + 2, top - 4, [8, 34, 13, 14][i], 1.6));
  for (let i = 0; i <= rows; i++) line(k, L, top - 8 - i * row, R, i === rows ? 0.6 : 0.28); for (const x of cols) k.ink([[x, top], [x, top - 8 - rows * row]], 0.35, { z: 0.1, step: 26 });
  for (let i = 0; i < Math.min(rows, 7); i++) { const y = top - 8 - (i + 1) * row + 3; k.paint(S.print).text(String((i + 1) * 10), 3.8, L + 6.5, y, { weight: 0.5 }); k.paint(S.carbon).scrawl(cols[1] + 3, y, [70, 54, 75, 48, 66, 73, 38][i], 4.6, 0.62, { loose: 1.25 }); k.text(['2.0', '1.5', '6.0', '.5', '4.0', '3.0', '1.0'][i], 4.4, cols[2] + 9, y, { weight: 0.62, hand: 0.1 }); k.scrawl(cols[3] + 3, y, 12, 4.4); }
  if (mark) { const y = top - 8 - mark * row + 5.4; k.anchor('tip', 0, y, 0); k.paint(S.crimson).ink(curve([[L + 30, y + 7.4], [L + 4, y + 5], [L - 3, y - 1], [L + 12, y - 7], [L + 60, y - 8.4], [L + 112, y - 6.6], [R + 3, y - 0.6], [L + 118, y + 6.8], [L + 66, y + 8.2], [L + 18, y + 6.8], [L - 1, y + 1.6], [L + 8, y - 5.4]], 4), 1.25, { z: 0.2, soft: 0.3 }); }
  // Three lines, for three people. The last one has a pencil ring round it for as long as there's only one person who can sign there.
  if (three) { for (let i = 0; i < 3; i++) { const y = -h / 2 + 53 - i * 18; k.paint(S.print); line(k, L + 34, y, R - 4, 0.45); k.words(L, y + 0.6, [24, 28, 21][i], 1.3); if (signed) k.paint(i ? S.carbon : S.pencil).scrawl(L + 46, y + 2, [44, 52, 30][i], 6.4, 0.8); } if (!signed || his) k.paint(S.pencil).ink(curve([[L + 70, -h / 2 + 27], [L + 34, -h / 2 + 24], [L + 27, -h / 2 + 18], [L + 40, -h / 2 + 11], [L + 84, -h / 2 + 9.4], [R - 4, -h / 2 + 13], [R + 1, -h / 2 + 20], [R - 14, -h / 2 + 26], [L + 80, -h / 2 + 28.4], [L + 44, -h / 2 + 26]], 4), 1, { z: 0.2, soft: 0.4 }); }
  else { k.paint(S.print); line(k, L, -h / 2 + 15, L + 56, 0.3); k.words(L, -h / 2 + 11, 16, 1.1); k.paint(S.carbon).scrawl(L + 4, -h / 2 + 17, 40, 6, 0.8); }
  if (!three) k.push().move(R - 21, -h / 2 + 19, 0).roll(0.12).paint(S.carbonPale).ink(oblong(40, 15, 2, 1), 0.9, { closed: true, z: 0.1 }).text('BAY 4', 7, 0, -3.4, { weight: 1.1 }).pop();
  thumb(k, w / 2 - 14, 4, 1.05, 0.5, recolor(S.grey, 0xa39a89), 0.1);
  k.paint(S.dull); k.wire([[-w / 2 + 12, T - 3.6, -1], [-w / 2 + 12.4, T - 3.4, 0.5], [-w / 2 + 22.6, T - 4.6, 0.5], [-w / 2 + 23, T - 4.8, -1]], 0.45, 4);
  const lay = (lift: number, z: number, turn = 0) => { const c = curl(s => 0.02 - lift * ease(-20, -h / 2, s) ** 2, -h / 2 - 2, h / 2 + 2, 1); return (p: V3): V3 => { const a = Math.sin(turn), v = c([p[0] - a * (p[1] - T), p[1] + a * p[0], p[2]]); return [v[0], v[1], v[2] + z + 2.4 * ease(-w / 2 + 40, -w / 2, p[0]) * ease(0, -h / 2, p[1])]; }; };
  const parts = [k.finish({ part: true, bend: lay(0.62, 0) })];
  for (let i = 1; i < pages; i++) { const q = new Shop(30 + i); sheet(q, [S.white, S.yellow, S.rose, S.buff][i]); q.paint(S.carbonPale).scrawl(L + 4, -h / 2 + 17, 40, 6, 0.8); q.paint(S.print); line(q, L, -h / 2 + 15, L + 56, 0.3); parts.push(q.finish({ part: true, bend: lay(0.62 - i * 0.19, -0.7 * i, 0.012 * (i % 2 ? 1 : -0.6)) })); }
  const m = gather(parts, { shade: 0.5 }); return held(m);
}

/** One hand, pressed on the glass after everyone had gone. */
export function copierSheet(): Mesh {
  const k = new Shop(27), w = 210, h = 297; k.paint(S.white).paper([-w / 2, 0, w / 2], cuts(-h / 2, h / 2, 9), { back: S.white });
  toner(k, w - 13, h - 14); k.push().move(8, -34, 0).roll(-0.09).size(1.06);
  // His cuff got in as well.
  k.paint({ ...S.toner, c: 0x55514a }).fill([[-39, -48], [-46, -118], [40, -118], [33, -50], [0, -58]], 0.08); k.paint({ ...S.toner, c: 0x77726a }); for (let i = 0; i < 7; i++) k.ink([[-36 + i * 11.6, -58 - (i % 2) * 2], [-41 + i * 12.6, -116]], 1.4, { z: 0.09, soft: 0.5, step: 20 });
  copied(k, { ...FLAT, fingers: FLAT.fingers.map((f, i) => ({ ...f, ring: i === 2, plaster: i === 0 })) }); k.pop();
  k.anchor('grip', w / 2 - 9, -h * 0.18, 0).anchor('grip2', -w / 2 + 9, -h * 0.18, 0);
  return held(k.finish({ shade: 0.3, bend: curl(s => -0.2 * ease(20, -h / 2, s) + 0.32 * ease(60, h / 2, s) ** 2, -h / 2 - 1, h / 2 + 1, 1) }));
}

const TIMES = ['5:40', '6:20', '7:00', '7:40', '8:20', '9:00'];
/** Dell's timetable. The end he taps it with has gone soft as cloth. */
export function folded(o?: Options): Mesh {
  const open = Number(o?.open ?? 0) > 0.5, w = 98, h = 206, k = new Shop(28), edge = (p: V3) => { const t = ease(h - 34, h, p[1]) + ease(9, 0, Math.min(...[-2, -1, 0, 1, 2].map(i => Math.abs(p[0] - i * w)))) * 0.35; return t; };
  const pale = (p: V3) => { const t = edge(p); return t ? blend(S.page.c, 0xf6f0e0, t) : undefined; };
  const xs = cuts(-2 * w, 2 * w, 16, [-w, 0, w], 1.4), ys = [0, 30, 60, 90, 120, 150, 172, 190, h];
  k.paint(S.page).paper(xs, ys, { back: S.page, tint: pale });
  // The cover, which is what everybody on the ferry has seen of it.
  const c = -1.5 * w; k.paint(S.print).fill([[c - 41, h - 66], [c + 41, h - 66], [c + 41, h - 18], [c - 41, h - 18]], 0.06); bus(k, c, h - 58, 66, { body: S.page, glass: S.print, tyre: S.page, trim: recolor(S.print, 0x9dbab0) });
  k.paint(S.print).text('STATION BUS', 8.2, c, h - 80, { weight: 1.35 }); k.words(c - 30, h - 88, 60, 1.5); k.paint(S.print).ink([[c - 41, h - 95], [c + 41, h - 95]], 0.8, { step: 14 });
  TIMES.forEach((t, i) => { const y = h - 108 - i * 13.6; k.paint(S.ink).text(t, 7, c - 36, y, { align: 'left', weight: 0.95 }); k.paint(S.soft).words(c - 4, y + 3.2, 40, 1.5); });
  // He has only ever needed the one.
  k.paint(S.carbon).ink(curve([[c - 40, h - 119], [c - 24, h - 111.4], [c - 8, h - 115], [c - 9, h - 125], [c - 27, h - 128], [c - 42, h - 122], [c - 37, h - 113], [c - 16, h - 111.6]], 4), 0.95, { z: 0.2, soft: 0.35 });
  for (const p of [-0.5, 0.5, 1.5]) { const m = p * w; k.paint(S.print).fill([[m - 41, h - 28], [m + 41, h - 28], [m + 41, h - 18], [m - 41, h - 18]], 0.06); k.paint(S.page).words(m - 34, h - 23, 60, 2); for (let i = 0; i < 9; i++) { const y = h - 42 - i * 16; k.paint(S.ink).words(m - 38, y, 22, 1.7); for (const u of [-8, 9, 26]) k.words(m + u, y, 9, 2); if (i % 2) k.paint(recolor(S.print, 0xc9d3bf)).fill([[m - 41, y - 7], [m + 41, y - 7], [m + 41, y + 7], [m - 41, y + 7]], 0.03); } }
  if (open) {
    const z = curl(s => { const i = Math.floor((s + 2 * w) / w), f = ((s + 2 * w) / w) % 1; return (i % 2 ? -1 : 1) * 0.3 * Math.min(1, Math.min(f, 1 - f) * 30) * (0.8 + 0.2 * Math.cos(f * 6)); }, -2 * w - 1, 2 * w + 1);
    const m = k.finish({ crease: 24, shade: 0.4, bend: p => { const v = z(p); return [v[0], v[1] - h / 2, v[2]]; } }); m.anchors.grip = [-0.17, -0.06, 0]; m.anchors.grip2 = [0.17, -0.06, 0]; return m;
  }
  const f = curl(s => { const q = clamp(-(s - w / 2) / w, 0, 3.999), i = Math.floor(q), t = s - (w / 2 - Math.round(q) * w); let u = i % 2 ? 1 : 0; if (Math.abs(t) < 1.4 && Math.round(q) > 0 && Math.round(q) < 4) { const e = ease(-1.4, 1.4, t); u = Math.round(q) % 2 ? 1 - e : e; } return Math.PI * u + 0.016 * Math.sin(i * 2.4); }, -3.5 * w - 1, w / 2 + 1, 1);
  k.anchor('tip', 0, 0, 0);
  const m = k.finish({ crease: 30, shade: 0.5, bend: p => { const v = f([p[1], -p[0] - 1.5 * w, p[2]]); return [v[0] - 26, v[1] + v[0] * 0, v[2] + 1.2 * Math.sin(v[0] * 0.03)]; } }); m.anchors.tip = [(h - 26) / 1000, 0, 0]; m.anchors.grip = [0, 0, 0]; return m;
}

/** Names, one under another. The third is by somebody who has just learned to. */
export function petition(o?: Options): Mesh {
  const n = int(o, 'count', 9, 0, 22), w = 210, h = 297, k = new Shop(29), T = h / 2, L = -w / 2 + 16, R = w / 2 - 14; k.paint(S.white).paper(cuts(-w / 2, w / 2, 6, [], 1), cuts(-h / 2, h / 2, 9, [0], 1), { back: S.white });
  k.paint(S.ink).text(String(o?.title ?? 'PETITION'), 12, 0, T - 30, { weight: 2, hand: 0.03 }); for (let i = 0; i < 3; i++) k.words(L, T - 41 - i * 5.4, i === 2 ? 96 : R - L, 1.5);
  k.paint(S.ghost).ink([[-w / 2, 0], [w / 2, 0.4]], 0.6, { z: 0.05, step: 20 }); mugRing(k, R - 24, -T + 52, 39 / 2);
  const inks = [S.ink, S.carbon, S.brown, S.ink, S.print, S.pencil, S.ink, S.carbon];
  for (let i = 0; i < 11; i++) { const y = T - 72 - i * 18.4; for (const c of [0, 1]) { const x = c ? 6 : L; k.paint(S.grey); line(k, x, y, x + (c ? R - 6 : 84), 0.3); k.text(String(i + 1 + c * 11), 3, x + 2.4, y + 1.4, { weight: 0.4 }); const id = c * 11 + i; if (id >= n) continue; const kid = id === 2, p = inks[(id * 5 + 3) % 8]; k.paint(p); if (kid) k.paint(S.crayon).text('PIM', 10.5, x + 26, y + 1.2, { weight: 1.7, hand: 0.16 }); else { const s = 4.6 + k.rand() * 3; k.push().move(x + 8, y + 1.6, 0).roll((k.rand() - 0.4) * 0.07).scrawl(0, 0, 38 + k.rand() * 34, s, 0.5 + k.rand() * 0.6).pop(); } } }
  k.anchor('grip', w / 2 - 9, -h * 0.18, 0).anchor('grip2', -w / 2 + 9, -h * 0.18, 0).anchor('tip', (n > 10 ? 6 : L) + 30, T - 72 - (n % 11) * 18.4, 0);
  return held(k.finish({ shade: 0.3, crease: 22, bend: curl(s => (s > 0 ? 0.07 : -0.07) + 0.2 * ease(80, T, s), -T - 1, T + 1, 1) }));
}

/** With a window, so you know what sort of letter it is. It has been a coaster for a fortnight. */
export function envelope(o?: Options): Mesh {
  const opened = !!o?.open, w = 220, h = 110, k = new Shop(38), x = -28, y = -14, win = oblong(88, 34, 4, 2, x, y), out = oblong(w, h, 1.5, 1);
  k.paint(S.white).fill(out, 1.1, [win]); k.paint({ ...S.white, c: 0xe2dccb }).loft([win.map(([a, b]): V3 => [a, b, 1.1]), win.map(([a, b]): V3 => [a, b, 0.35])].reverse(), { inside: true });
  k.paint({ ...S.sky, c: 0xcdd3cb }).fill(win, 0.35); k.paint(S.ink).text('N TARRANT', 5, x - 38, y + 5, { align: 'left', weight: 0.6, z: 0.42 }); k.words(x - 38, y - 1.6, 46, 1.6, { z: 0.42 }).words(x - 38, y - 7, 34, 1.6, { z: 0.42 });
  k.paint(S.clear).ink([[x - 40, y + 13.5], [x - 14, y + 13.5]], 1, { z: 0.6 }).ink([[x + 20, y - 13], [x + 40, y - 11]], 0.8, { z: 0.6 });
  k.paint(S.print).text('COUNTY OF LONGTIDE', 4.4, -w / 2 + 10, h / 2 - 15, { align: 'left', weight: 0.7, z: 1.2 }).words(-w / 2 + 10, h / 2 - 20.5, 46, 1.2, { z: 1.2 });
  k.paint(S.crimson).ink(oblong(26, 21, 0.8, 1, w / 2 - 22, h / 2 - 19), 0.7, { closed: true, z: 1.2 }).words(w / 2 - 32, h / 2 - 15, 20, 1.6, { z: 1.2 }).words(w / 2 - 32, h / 2 - 20, 16, 1.6, { z: 1.2 });
  mugRing(k, w / 2 - 46, -14, 39, 1.2);
  k.paint(S.white).loft([out.map(([a, b]): V3 => [a, b, 0]), out.map(([a, b]): V3 => [a, b, 1.1])]);
  // The back: a flap, licked down at one end only.
  k.push().turn(Math.PI).paint(S.white).fill(out, 0).paint({ ...S.white, c: 0xe9e2d0 }).fill([[-w / 2, h / 2], [-14, -8], [14, -8], [w / 2, h / 2]], 0.5); k.paint(S.ghost).ink([[-w / 2, h / 2], [-14, -8], [14, -8], [w / 2, h / 2]], 0.6, { z: 0.55, step: 20 }); k.pop();
  if (opened) { k.paint({ ...S.white, c: 0xe9e2d0 }); const p: V2[] = [[-w / 2, h / 2]]; for (let i = 0; i <= 20; i++) p.push([-w / 2 + w * i / 20, h / 2 + 1 + k.rand() * 5.5]); p.push([w / 2, h / 2]); k.fill(p.reverse(), 0.1).fill(p, 0.1, [], { inside: true }); }
  k.score(cuts(-w / 2, w / 2, 6), [-h / 2, h / 2]).anchor('grip', w / 2 - 12, -h * 0.2, 0.6).anchor('grip2', -w / 2 + 12, -h * 0.2, 0.6);
  return held(k.finish({ shade: 0.4, crease: 40, bend: p => [p[0], p[1], p[2] + 2.2 * (1 - (p[0] / 110) ** 2) - 0.6] }));
}

/** The county, folded wrong by three generations and taped where it gave up. */
export function map(o?: Options): Mesh {
  const open = Number(o?.open ?? 0) > 0.5, w = 105, h = 200, k = new Shop(39);
  const river: V2[] = curve([[-2 * w, 30], [-150, 44], [-92, 20], [-40, 36], [6, 8], [38, -34], [60, -100]], 5), wide = (d: number) => river.map(([x, y], i): V2 => [x + d * 0.3, y - d * (1 + i * 0.02)]);
  if (open) {
    const xs = cuts(-2 * w, 2 * w, 8, [-w, 0, w], 1.2), ys = cuts(-h / 2, h / 2, 4, [0], 1.2); k.paint({ ...S.page, c: 0xdfe0bd }).paper(xs, ys, { back: S.white });
    k.paint(recolor(S.sky, 0x86b2b4)).fill([...wide(-9), ...wide(13).reverse()], 0.05); k.fill([[46, -h / 2], [2 * w, -h / 2], [2 * w, -28], [160, -40], [128, -66], [90, -58], [62, -78]], 0.045);
    k.paint(recolor(S.leather, 0xb99a62)); for (let i = 0; i < 3; i++) k.ink(curve([[-190, 78 - i * 9], [-120, 90 - i * 12], [-50, 78 - i * 7], [30, 86 - i * 13], [120, 70 - i * 10], [200, 82 - i * 9]], 3), 0.5, { z: 0.07 });
    k.paint(S.crimson).ink(curve([[-200, -10], [-130, -22], [-60, -14], [-10, -6], [40, 22], [100, 40], [205, 30]], 4), 1.4, { z: 0.1 }); k.paint(S.white).ink(curve([[-60, -14], [-70, -60], [-50, -98]], 4), 1.1, { z: 0.1 }).ink(curve([[100, 40], [110, 0], [150, -30]], 4), 1.1, { z: 0.1 });
    k.paint(S.ink); for (const [x, y] of [[-10, -6], [-60, -14], [100, 40], [150, -30], [-130, 60]] as const) k.fill(oblong(4, 4, 0.5, 1, x, y), 0.14).words(x + 4, y + 3, 18, 1.8); k.paint(S.carbon).ink(circle(9, 14, -10, -4), 0.8, { closed: true, z: 0.16, soft: 0.4 });
    k.paint(recolor(S.crease, 0xd8cfa4)); for (const x of [-w, 0, w]) k.ink([[x, -h / 2], [x, h / 2]], 0.9, { z: 0.12, step: 16 }); k.ink([[-2 * w, 0], [2 * w, 0]], 0.9, { z: 0.12, step: 16 });
    k.paint({ ...S.stain, c: 0xdcc987 }).fill([[-w - 9, -42], [-w + 9, -44], [-w + 10, 6], [-w - 8, 8]], 0.18).fill([[-w - 26, -8], [-w + 24, -10], [-w + 24, 8], [-w - 26, 10]], 0.2);
    const z = curl(s => { const i = Math.floor((s + 2 * w) / w), f = ((s + 2 * w) / w) % 1; return (i % 2 ? -1 : 1) * 0.24 * Math.min(1, Math.min(f, 1 - f) * 24); }, -2 * w - 1, 2 * w + 1); const m = k.finish({ crease: 20, shade: 0.35, bend: p => { const v = z(p); return [v[0], v[1], v[2] + 7 * ease(16, 0, Math.abs(v[1]))]; } }); m.anchors.grip = [-0.2, -0.05, 0]; m.anchors.grip2 = [0.2, -0.05, 0]; return m;
  }
  k.paint({ ...S.print, c: 0x2f5a4c }).fill(oblong(w, h, 2, 1), 5.4); k.paint({ ...S.page, c: 0xdfe0bd }).fill([[-w / 2 + 8, -h / 2 + 12], [w / 2 - 8, -h / 2 + 12], [w / 2 - 8, 34], [-w / 2 + 8, 34]], 5.5);
  k.paint(recolor(S.sky, 0x86b2b4)).fill([...curve([[-w / 2 + 8, 4], [-20, 14], [10, -10], [24, -40], [18, -h / 2 + 12]], 4), ...curve([[4, -h / 2 + 12], [6, -44], [-6, -22], [-24, -6], [-w / 2 + 8, -14]], 4)], 5.6); k.paint(S.crimson).ink(curve([[-w / 2 + 8, -50], [-10, -34], [14, -14], [w / 2 - 8, 16]], 4), 1.2, { z: 5.7 });
  k.paint({ ...S.page, vary: 0 }).text('LONGTIDE', 11, 0, 74, { weight: 1.9, z: 5.5 }).text('COUNTY', 7, 0, 59, { weight: 1.1, z: 5.5 }).text('SHEET 12', 5, 0, 44, { weight: 0.8, z: 5.5 });
  k.paint({ ...S.stain, c: 0xdcc987 }).fill([[w / 2 - 13, -30], [w / 2 + 0.2, -30], [w / 2 + 0.2, 26], [w / 2 - 12, 28]], 5.65);
  // Eight thicknesses, none of them lined up.
  for (let i = 0; i < 7; i++) { const z = 5.3 - i * 0.78, dx = (k.rand() - 0.5) * 2.4, dy = (k.rand() - 0.5) * 2.6, p = oblong(w + dx * 0.6, h + dy * 0.5, 1, 1, dx * 0.6, dy * 0.5); k.paint(i % 2 ? S.white : { ...S.page, c: 0xd6d8b4 }).loft([p.map(([x, y]): V3 => [x, y, z - 0.62]), p.map(([x, y]): V3 => [x, y, z])], { caps: 'last' }); }
  k.push().turn(Math.PI).paint({ ...S.print, c: 0x2f5a4c }).fill(oblong(w, h, 2, 1), 0).pop();
  k.score([-w / 2, 20, 28, 40, w / 2], [-h / 2, h / 2]).anchor('grip', w / 2 - 12, -h * 0.2, 2.7).anchor('grip2', -w / 2 + 12, -h * 0.2, 2.7);
  return held(k.finish({ shade: 0.6, bend: p => [p[0], p[1], p[2] + 1.6 * (p[2] / 5.4) * ease(20, w / 2, p[0])] }));
}
export { fives };
