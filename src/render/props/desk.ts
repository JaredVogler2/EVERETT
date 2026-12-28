// Things that live on tables, windowsills and hooks by the door.
import type { Options } from '../pieces/index.ts';
import { bus } from './art.ts';
import { S, recolor, num } from './stuff.ts';
import { M, Shop, TAU, arc, blend, circle, clamp, curve, curve3, ease, held, mix, oblong, oval, type Mesh, type Paint, type V2, type V3 } from './shop.ts';

const cloth = (c: number): Paint => ({ c, m: M.cloth, vary: 0.04 }), paint = (c: number, vary = 0.03): Paint => ({ c, m: M.paint, vary });

/** A pencil lying from a (the rubber) to b (the point), inside some bigger thing. */
export function pencilIn(k: Shop, a: V3, b: V3, r: number, o: { c?: number; stub?: boolean; both?: boolean; blunt?: number; bitten?: boolean } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), body = paint(o.c ?? 0x3d6a6a, 0.02), wood = { ...S.ash, c: 0xdcb887 }, lead = { ...S.pencil, m: M.metal, c: 0x3a3a3f }, six = Math.PI / 6;
  const nose = (flip: boolean) => {
    const at = (s: number) => flip ? s : L - s, order = <T,>(l: T[]) => flip ? [...l].reverse() : l, hex = (s: number, w: number): V2 => [s, w], cone = r * 5.2;
    const rings: [number, number, boolean][] = [[cone, r, true], [r * 1.5, r * 0.34, false], [o.blunt ?? r * 0.35, r * 0.16, false]];
    k.turned(a, b, order(rings.map(([s, w]) => hex(at(s), w))), 12, { from: six, caps: flip ? 'first' : 'last', paint: q => (flip ? 1 - q : q) === 0 ? wood : lead, shape: (s, w, t) => { const i = Math.round((t - six) / TAU * 12) % 2; return w === r ? [s + (i ? (flip ? -1 : 1) * r * 0.62 : 0), i ? w * 0.875 : w] : [s, w * (o.both ? 0.9 + 0.2 * Math.abs(Math.sin(t * 5.3)) : 1)]; } });
  };
  const from = o.both ? r * 5.2 : o.stub ? 0.4 : r * 4.4, to = L - r * 5.2; k.paint(body).turned(a, b, [[from, r], [to, r]], 12, { from: six, caps: o.stub ? 'first' : false, shape: (s, w, t) => { const i = Math.round((t - six) / TAU * 12) % 2; return [s === to && i ? s + r * 0.62 : s === from && o.both && i ? s - r * 0.62 : s, i ? w * 0.875 : w]; } });
  nose(false); if (o.both) nose(true);
  if (!o.both && !o.stub) { k.paint(S.brass).turned(a, b, [[r * 1.1, r * 1.02], [r * 1.9, r * 1.1], [r * 2.2, r * 0.98], [r * 2.9, r * 1.1], [r * 3.3, r * 0.98], [r * 4.5, r * 1.04]], 10); k.paint(recolor(S.felt, 0xc98f83)).tone({ m: M.paint }).turned(a, b, [[0.2, r * 0.7], [r * 0.5, r * 0.98], [r * 1.2, r]], 10, { caps: 'first', shape: (s, w, t) => [s + (s < 1 ? Math.cos(t) * r * 0.24 + r * 0.24 : 0), w] }); }
  if (o.bitten) for (let i = 0; i < 9; i++) { const s = r * (5.6 + k.rand() * 7), t = i * 2.1 + k.rand(), d: V3 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L]; k.paint(i % 3 ? wood : recolor(body, 0x274646)); const c = r * 0.93; k.patch([[0, 0], [1.9, 0.2], [1.6, 1], [0.2, 0.8]].map(([u, v]): V3 => { const g = t + v * 0.5; return [a[0] + d[0] * (s + u), a[1] + c * Math.sin(g), a[2] - c * Math.cos(g)]; }), [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3], { both: true }); }
}
/** Six inches shorter than it was. She thinks with her teeth. */
export function pencil(o?: Options): Mesh { const k = new Shop(80), L = num(o, 'long', 128); pencilIn(k, [-44, 0, 0], [L - 44, 0, 0], 3.7, { c: 0x3d6a6a, bitten: true, blunt: 2 }); k.anchor('tip', L - 45, 0, 0); return k.finish({ crease: 24, shade: 0.5 }); }

/** Masking tape, with the pen kept in the hole. `kind: 1` is the blue off the works. Whoever had it last folded the end over for you. */
export function tape(o?: Options): Mesh {
  const works = num(o, 'kind', 0) === 1, k = new Shop(81), R = 55, r = 38.5, h = 25, blue = paint(works ? 0x3c6f8f : 0xcdb27a), core: Paint = recolor(S.kraft, 0xa8834f);
  const flat = !!o?.flat;
  if (flat) k.push().pitch(-Math.PI / 2);
  k.push().pitch(Math.PI / 2);
  k.paint(core).spin([[r, h / 2], [r, -h / 2], [r + 3, -h / 2 - 0.3]], 26); k.paint(core).spin([[r + 3, h / 2 + 0.3], [r, h / 2]], 26);
  const wraps = (y: number, s: number): V2[] => [[r + 3, y], [r + 6, y - s * 0.5], [r + 9.4, y - s * 0.1], [R - 4, y - s * 0.7], [R - 0.6, y - s * 0.3], [R, y - s * 1]]; const lo = wraps(-h / 2, -1), hi = wraps(h / 2, 1).reverse();
  k.paint(blue).spin([...lo, ...hi], 30, { tint: (_p, _u, v) => blend(blue.c, works ? 0x2d566f : 0xa88c55, Math.sin(v * 2.1) * 0.5 + 0.3) }); k.pop();
  // The end, lifted, folded back on itself.
  k.paint(recolor(blue, works ? 0x4a7f9f : 0xdcc58e)).loft([-h / 2 + 0.3, h / 2 - 0.3].map(z => [...arc(R + 0.35, 0.9, 1.35, 5), [8.4, 57.2] as V2, [4, 60.4] as V2, [-2, 63.2] as V2, [-10, 65.4] as V2].map(([x, y]): V3 => [x, y, z]).reverse()), { open: true, both: true }).loft([-h / 2 + 0.6, h / 2 - 0.2].map(z => [[-9.8, 66.2], [-3, 64.2], [2, 61.7]].map(([x, y]): V3 => [x, y, z])), { open: true, both: true });
  if (flat) {
    k.anchor('tip', -10, 65, 0).pop();
    // Set the pen down beside the roll. The clip keeps it from rolling.
    k.paint(paint(0x303139)).turned([-69, -6.3, 74], [66, -6.3, 70],
      [[0, 4.4], [3, 6.4], [41, 6.4], [42, 5.5], [119, 5.5], [131, 2], [135, .7]], 10,
      { caps: true, tint: p => p[0] < -27 ? 0x28466a : p[0] > 50 ? 0xbdb6a6 : undefined });
    k.paint(S.steel).wire([[-65, -.8, 74], [-62, 2.2, 74], [-35, .9, 73], [-33, 0, 73]], 1.1, 5);
    return k.finish({ crease: 40, shade: .7, stand: true });
  }
  if (!works) k.paint(paint(0x2b3036)).turned([-19, -31.6, 44], [12, 27, -34], [[0, 5.4], [1, 6.4], [38, 6.8], [39, 5.6], [98, 5.6], [102, 4]], 9, { caps: true, tint: p => p[2] > 18 ? 0x3d5b78 : p[2] < -22 ? 0xd9d3c4 : undefined });
  k.anchor('tip', -10, 65, 0).anchor('grip', 0, -47, 0); return held(k.finish({ crease: 40, shade: 0.7 }));
}

const SKIN = [0xd9ab88, 0x7d5038, 0xb98463, 0x6f4630, 0xe0b597, 0xa9744f], HAIR = [0x2a1d17, 0x8c8680, 0x5a3a26, 0x1d1613, 0xb4552d, 0xd9d5cc], TOP = [0x4f6d7a, 0x9a6a3a, 0x7d8c6f, 0xb9862e, 0x5b4a63, 0xc9b48a, 0x7a3a42, 0x3f5a52];
/** Two people, on a day somebody wanted to keep. `who` picks which two. A smaller picture has been tucked into the corner since. */
export function photo(o?: Options): Mesh {
  const id = Math.round(num(o, 'who', 0)), k = new Shop(82), pick = new Shop(700 + id * 17), W = 138, H = 184, wood = [S.walnut, S.beech, { ...S.black, m: M.wood, c: 0x35312d }][id % 3], r = () => pick.rand(), of = <T,>(l: T[]) => l[Math.floor(r() * l.length) % l.length];
  // Mitred by eye. One corner has opened and been pulled shut with a staple.
  const prof: V2[] = [[0, 0], [0, 9], [5, 11], [10, 9.6], [15, 6]], at = (i: number, d: number, z: number): V3 => { const sx = [1, 1, -1, -1][i], sy = [-1, 1, 1, -1][i]; return [sx * (W / 2 - d), sy * (H / 2 - d), z]; };
  for (let s = 0; s < 4; s++) { k.paint(wood); const n = (s + 1) % 4; k.patch(prof.flatMap(([d, z]) => [at(s, d, z), at(n, d, z)]), prof.flatMap(([d]): V2[] => s % 2 ? [[-W / 2 + d, d], [W / 2 - d, d]] : [[-H / 2 + d, d], [H / 2 - d, d]]), prof.slice(1).flatMap((_, i) => [i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2])); k.paint({ ...S.dark, c: 0x2a1c12 }).ink([[at(s, 0.4, 0)[0], at(s, 0.4, 0)[1]], [at(s, 15, 0)[0], at(s, 15, 0)[1]]], s === 1 ? 0.9 : 0.35, { z: 10.4, lift: p => { const d = Math.min(W / 2 - Math.abs(p[0]), H / 2 - Math.abs(p[1])); return [p[0], p[1], 0.15 + (d < 5 ? mix(9, 11, d / 5) : d < 10 ? mix(11, 9.6, (d - 5) / 5) : mix(9.6, 6, (d - 10) / 5))]; }, step: 3 }); }
  k.paint(S.nickel).wire([[W / 2 - 11, H / 2 - 3.4, 9.8], [W / 2 - 11, H / 2 - 3.4, 11.3], [W / 2 - 3.4, H / 2 - 10.4, 11.3], [W / 2 - 3.4, H / 2 - 10.4, 9.8]], 0.5, 4);
  // The print. Everything has gone a little towards tea.
  const w = W / 2 - 14, h = H / 2 - 14, z = 5.2, fade = (c: number) => blend(c, 0xc9ab7d, 0.26), f = (c: number): Paint => ({ c: fade(c), m: M.paper, vary: 0 }), ground = -h + 22 + r() * 10, sky = of([0xb9cdd2, 0xd9c6a4, 0xc7cfc4]);
  k.paint(f(sky)).patch([[-w, -h, z], [w, -h, z], [w, h, z], [-w, h, z]], [[-w, -h], [w, -h], [w, h], [-w, h]], [0, 1, 2, 0, 2, 3], { tint: p => fade(blend(0xe6dcc2, sky, ease(-20, h, p[1]))) });
  k.paint(f(0x8fa9a6)).fill([[-w, ground], [w, ground], [w, ground + 24], [-w, ground + 22]], z + 0.05); k.paint(f(0x6d7f6a)).fill([[-w, ground + 21], ...curve([[-w, ground + 27], [-30, ground + 31], [6, ground + 25], [w, ground + 30]], 4), [w, ground + 22]].reverse() as V2[], z + 0.08); k.paint(f([0xa98f68, 0x7c6a55, 0x8f9474][id % 3])).fill([[-w, -h], [w, -h], [w, ground], [-w, ground]], z + 0.1);
  if (id % 2) { k.paint(f(0x9a5a48)).fill([[-w + 4, ground + 22], [-w + 34, ground + 22], [-w + 30, ground + 34], [-w + 8, ground + 34]], z + 0.12); k.paint(f(0xe6dcc2)).fill([[-w + 12, ground + 34], [-w + 26, ground + 34], [-w + 26, ground + 41], [-w + 12, ground + 41]], z + 0.12); } else { k.paint(f(0x6b5138)); for (let i = 0; i < 4; i++) k.ink([[w - 8 - i * 15, ground - 6], [w - 8 - i * 15, ground + 16]], 2.6, { z: z + 0.13 }); k.ink([[w, ground + 13], [w - 60, ground + 12]], 2, { z: z + 0.14 }); }
  const kid = r() < 0.4 ? Math.floor(r() * 2) : -1, body = (i: number) => {
    const s = i ? 1 : -1, small = kid === i, tall = small ? 0.62 : 0.94 + r() * 0.16, x = s * (small ? 17 : 15.5), y0 = -h - 2, sh = y0 + 78 * tall, wide = small ? 12 : 17 + r() * 4, skin = SKIN[Math.floor(r() * 6)], hair = HAIR[Math.floor(r() * 6)], top = TOP[(id * 3 + i * 5 + Math.floor(r() * 3)) % 8], head = small ? 9.6 : 10.6, hy = sh + head * 1.32, zz = z + 0.18 + i * 0.3, lean = -s * (2 + r() * 2);
    const style = Math.floor(r() * 5); k.paint(f(hair)); if (style === 1) k.fill(curve([[x + lean - head * 1.15, hy - head * 1.5], [x + lean - head * 1.2, hy + head * 0.6], [x + lean, hy + head * 1.4], [x + lean + head * 1.2, hy + head * 0.6], [x + lean + head * 1.15, hy - head * 1.5]], 4), zz + 0.02); if (style === 2) k.fill(circle(head * 1.42, 16, x + lean, hy + head * 0.3), zz + 0.02);
    k.paint(f(top)).fill([...curve([[x - wide * 1.02, y0], [x - wide * 1.06, sh - 16], [x - wide * 0.86, sh - 4], [x - 5, sh + 1], [x + 5, sh + 1], [x + wide * 0.86, sh - 4], [x + wide * 1.06, sh - 16], [x + wide * 1.02, y0]], 4)].reverse(), zz + 0.05);
    k.paint(f(blend(skin, 0x2a1710, 0.16))).fill([[x + lean - 4, sh - 3], [x + lean + 4, sh - 3], [x + lean + 4.4, hy - head * 0.6], [x + lean - 4.4, hy - head * 0.6]], zz + 0.07); k.paint(f(skin)).fill(oval(head * 0.86, head * 1.04, 18, x + lean, hy), zz + 0.1);
    k.paint(f(hair)); const cap = arc(head * 1.06, 0.12, Math.PI - 0.12, 10, x + lean, hy + head * 0.16); if (style !== 3) k.fill([...cap, [x + lean - head * 0.7, hy + head * 0.42], [x + lean + s * head * 0.2, hy + head * 0.62], [x + lean + head * 0.72, hy + head * 0.36]], zz + 0.13); else { k.fill([[x + lean - head * 1.05, hy + head * 0.42], ...arc(head * 0.98, Math.PI, 0, 8, x + lean, hy + head * 0.42).slice(1, -1), [x + lean + head * 1.05, hy + head * 0.42]].reverse() as V2[], zz + 0.13); k.fill(oblong(head * 2.5, head * 0.24, 1, 1, x + lean + s * 3, hy + head * 0.46), zz + 0.14); }
    if (style === 4) k.fill(circle(head * 0.42, 9, x + lean, hy + head * 1.25), zz + 0.12);
    k.paint(f(blend(skin, 0x4a1c14, 0.6))).ink(arc(head * 0.36, Math.PI + 0.35, TAU - 0.35, 5, x + lean, hy - head * 0.28), 0.8, { z: zz + 0.14 }); k.paint(f(0x2a201a)); for (const e of [-1, 1]) k.fill(oval(0.8, 1, 6, x + lean + e * head * 0.34, hy + head * 0.06), zz + 0.14);
    return { x, sh, wide, top, skin };
  };
  const a = body(0), b = body(1);
  // An arm round the other one's shoulders.
  const big = a.sh > b.sh ? a : b, sm = big === a ? b : a, dir = Math.sign(sm.x - big.x); k.paint(f(big.top)).ink(curve([[big.x + dir * big.wide * 0.8, big.sh - 8], [mix(big.x, sm.x, 0.5), sm.sh + 1], [sm.x + dir * sm.wide * 0.55, sm.sh - 1]], 4), 7.4, { z: z + 0.75, step: 30 }); k.paint(f(big.skin)).fill(oval(5, 3.6, 10, sm.x + dir * sm.wide * 0.78, sm.sh - 3), z + 0.8);
  k.paint(f(0xf4ead2)); for (const [p, q] of [[[-w, -h], [-w, h]], [[w, -h], [w, h]], [[-w, h], [w, h]], [[-w, -h], [w, -h]]] as [V2, V2][]) k.ink([p, q], 5, { z: z + 0.9 });
  k.paint(S.clear).ink([[-w + 10, h - 12], [-w + 2, h - 30]], 1.1, { z: z + 1 });
  // Smaller, newer, tucked in.
  k.push().move(-W / 2 + 25, -H / 2 + 31, 8.4).roll(0.11).paint(S.white).plate(oblong(31, 39, 0.6, 1), 0.5, {}); k.paint(f(0x9fb7bd)).fill([[-12.6, -13], [12.6, -13], [12.6, 16.6], [-12.6, 16.6]], 0.35); k.paint(f(TOP[(id * 5 + 2) % 8])).fill([[-9, -13], [9, -13], [7, 0], [-7, 0]], 0.4); k.paint(f(SKIN[(id * 7 + 1) % 6])).fill(circle(6, 12, 0, 5), 0.45); k.paint(f(HAIR[(id * 5 + 3) % 6])).fill(arc(6.3, 0.1, Math.PI - 0.1, 8, 0, 5.6), 0.5); k.pop();
  // Back, and the strut it stands on.
  k.paint({ ...S.kraft, c: 0x8b6f48 }); k.patch([[-W / 2 + 0.4, -H / 2 + 0.4, 0], [W / 2 - 0.4, -H / 2 + 0.4, 0], [W / 2 - 0.4, H / 2 - 0.4, 0], [-W / 2 + 0.4, H / 2 - 0.4, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 2, 1, 0, 3, 2]); if (!o?.wall) { k.push().move(0, 34, 0).pitch(0.34).paint({ ...S.kraft, c: 0x6d553a }).plate([[-13, 0], [-24, -124], [24, -124], [13, 0]], 2, { z: -2 }).pop(); }
  k.anchor('grip', W / 2 - 6, -H * 0.2, 5).anchor('grip2', -W / 2 + 6, -H * 0.2, 5).anchor('hang', 0, H / 2 - 8, 0); return held(k.finish({ shade: 0.6, crease: 36 }));
}

/** Six cups, six people. Tea in all of them. The handle is at the origin; the drink is on your left. */
export function mug(o?: Options): Mesh {
  const kind = ((Math.round(num(o, 'kind', 0)) % 6) + 6) % 6, full = clamp(num(o, 'full', 0.72)), k = new Shop(90 + kind), tea: Paint = { c: kind === 2 ? 0xc9a077 : 0x7a4526, m: M.glass, vary: 0 };
  const [R, H, T] = [[42, 78, 1.4], [45, 92, 5], [35, 70, 3.4], [41, 94, 5.5], [41, 80, 6], [42, 92, 4.4]][kind], cx = -R - 21, seg = 24; k.push().move(cx, -H * 0.52, 0);
  const pour = (r: number, y: number) => { k.paint(tea).spin([[r, y], [r * 0.6, y + 0.001], [1e-3, y]], 18, { tint: p => blend(tea.c, 0x3a1d10, ease(r * 0.55, r, Math.hypot(p[0], p[2])) * 0.7) }); }, handle = (p: V3[], w: number, t: number, n = 7) => { const q = curve3(p, 4); k.loft(q.map((c, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, thick = t * (1 + 0.35 * Math.abs(i / (q.length - 1) * 2 - 1) ** 3); return Array.from({ length: n + 1 }, (_, j): V3 => { const s = j / (n + 1) * TAU; return [c[0] - dy / l * Math.sin(s) * thick, c[1] + dx / l * Math.sin(s) * thick, c[2] - Math.cos(s) * w]; }); })); };
  if (kind === 0) {                                                               // enamel, been dropped down a slip
    const e = S.enamel, rim = paint(0x2f4a63), chip = { ...S.black, c: 0x3a2c26 }; k.paint(e).spin([[1e-3, 0.8], [R - 7, 0], [R - 2, 3], [R - 0.4, 10], [R, H - 4]], seg); k.paint(rim).spin([[R, H - 4], [R + 1.4, H - 1.6], [R + 0.4, H], [R - 1.6, H - 0.6], [R - 1.6, H - 5]], seg); k.paint(e).spin([[R - 1.6, H - 5], [R - 2, 10], [R - 6, 4], [1e-3, 3]], seg); k.paint(rim); handle([[R - 1, H - 14, 0], [R + 16, H - 14, 0], [R + 23, H * 0.56, 0], [R + 14, H * 0.25, 0], [R - 1, H * 0.22, 0]], 5.4, 1.5);
    for (const [a, y, s] of [[1.2, 7, 6], [1.45, 12, 3.4], [2.5, 60, 4.4], [-0.6, 5, 5]]) { k.paint(chip); const p = curve(Array.from({ length: 6 }, (_, i): V2 => [Math.cos(i * TAU / 6) * s * (0.6 + k.rand() * 0.6), Math.sin(i * TAU / 6) * s * (0.6 + k.rand() * 0.5)]), 2, true), wrap = (q: number) => (v: V3): V3 => { const t = a + v[0] / R; return [Math.sin(t) * (R + q), y + v[1], Math.cos(t) * (R + q)]; }; k.fill(p, 0, [], { lift: wrap(0.1) }); k.paint({ ...S.dull, c: 0x5e5a58 }).fill(p.map(([x, w]): V2 => [x * 0.55, w * 0.55]), 0, [], { lift: wrap(0.25) }); } pour(R - 2, 5 + (H - 14) * full);
  } else if (kind === 1) {                                                        // thrown on a wheel by somebody who had just got good
    const clay = paint(0x9c7450), glaze = paint(0x3f5f66), run = (a: number) => H * (0.36 + 0.07 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5) + 0.03 * Math.sin(a * 11)); const belly: V2[] = [[R - 9, 0], [R - 5, 2], [R - 1.4, 12], [R + 2, H * 0.36], [R + 1, H * 0.62], [R - 2, H * 0.85], [R - 1, H - 2]];
    k.paint(clay).spin([[1e-3, 1], ...belly.slice(0, 4)], seg + 4); k.paint(glaze).spin([...belly.slice(2, 4).map(([r, y]): V2 => [r + 0.7, y]), ...belly.slice(4), [R - 2.6, H], [R - 5, H - 2], [R - 5, 12], [1e-3, 6]], seg + 4, { shape: (r, y, a) => y < 20 && y > 8 && r > 40 ? r : r, tint: p => blend(0x3f5f66, 0x8aa39a, ease(H * 0.5, H, p[1]) * 0.7), lift: p => { const a = Math.atan2(p[2], p[0]); return p[1] > 8 && p[1] < 14 && Math.hypot(p[0], p[2]) > R - 4 ? [p[0], run(a), p[2]] : p; } });
    for (let i = 0; i < 4; i++) k.paint(recolor(clay, 0x86613f)).spin([[R - 3 + i * 1.3, 7 + i * 5], [R - 2.2 + i * 1.3, 8 + i * 5]], seg); k.paint(glaze); handle([[R - 3, H - 16, 0], [R + 14, H - 10, 0], [R + 24, H * 0.52, 0], [R + 13, H * 0.27, 0], [R, H * 0.2, 0]], 7.4, 3.6); k.push().move(R + 12, H - 7.5, 0).paint(glaze).turned([0, -2, 0], [0, 3, 0], [[0, 6], [3.4, 6], [4.6, 4], [3.6, 1e-3]], 10).pop(); pour(R - 5, 8 + (H - 20) * full);
  } else if (kind === 2) {                                                        // a child's: two handles once, one now
    const c = paint(0xe3d3a8), band = paint(0x4d7d86), fish = paint(0x35557c), pots = (r: number): V2[] => [[1e-3, 0.6], [r - 5, 0], [r - 1, 3], [r, 9]]; k.paint(c).spin([...pots(R), [R, 22]], seg); k.paint(band).spin([[R, 22], [R, 25]], seg); k.paint(c).spin([[R, 25], [R, H - 9]], seg); k.paint(band).spin([[R, H - 9], [R, H - 1.4], [R - 1.4, H], [R - 3.2, H - 1]], seg); k.paint(c).spin([[R - 3.2, H - 1], [R - 3.6, 9], [1e-3, 5]], seg); k.paint(band); handle([[R - 1, H - 16, 0], [R + 13, H - 14, 0], [R + 17, H * 0.5, 0], [R + 10, H * 0.26, 0], [R - 1, H * 0.26, 0]], 5, 3);
    for (const y of [H - 17, H * 0.27]) k.paint(recolor(c, 0xf0e6cc)).push().move(-R + 0.4, y, 0).turned([0, 0, 0], [-1, 0, 0], [[0, 5], [1.2, 4.6], [1.4, 1e-3]], 9).pop();   // filed flat where the other one was
    for (const [a, y, s] of [[0.1, 40, 1], [1.55, 46, 0.8], [-1.5, 38, -0.9]]) { const wrap = (v: V3): V3 => { const t = a + v[0] / R; return [Math.sin(t) * (R + v[2]), y + v[1], Math.cos(t) * (R + v[2])]; }; k.paint(fish).fill(curve([[-9 * s, 0], [-2 * s, 5], [7 * s, 2.4], [10 * s, 0], [7 * s, -2.4], [-2 * s, -5]], 3, true), 0.2, [], { lift: wrap }).fill([[-8 * s, 0], [-14 * s, 4.6], [-14 * s, -4.6]], 0.2, [], { lift: wrap }); k.paint(S.ink).fill(circle(0.9, 6, 5.6 * s, 0.8), 0.4, [], { lift: wrap }); } pour(R - 3.6, 6 + (H - 14) * full);
  } else if (kind === 3) {                                                        // the works canteen, and Araldite
    const c = paint(0xe9e3d2), green = paint(0x476b56); k.paint(c).spin([[1e-3, 2], [R - 8, 2], [R - 6, 0], [R - 2, 2], [R, 7], [R - 1.5, H * 0.45], [R - 1.2, H - 20]], seg); k.paint(green).spin([[R - 1.2, H - 20], [R - 0.8, H - 14]], seg).spin([[R - 0.7, H - 11.6], [R - 0.6, H - 9.8]], seg); k.paint(c).spin([[R - 0.8, H - 14], [R - 0.7, H - 11.6]], seg).spin([[R - 0.6, H - 9.8], [R + 0.3, H - 3], [R - 2, H], [R - 5, H - 2], [R - 6, 12], [1e-3, 8]], seg);
    k.paint(c); const loop: V3[] = [[R - 3, H - 24, 0], [R + 13, H - 22, 0], [R + 21, H * 0.5, 0], [R + 12, H * 0.27, 0], [R - 3, H * 0.27, 0]]; handle(loop, 6, 4.4); k.paint({ c: 0xb88a3c, m: M.glass, vary: 0 }); for (const [x, y, a] of [[R + 9, H - 22, 1.35], [R + 17.4, H * 0.38, -0.9]]) k.push().move(x, y, 0).roll(a).turned([-0.9, 0, 0], [0.9, 0, 0], [[0, 5], [0.9, 6.9], [1.8, 5]], 12, { shape: (s, r, t) => [s, r * (1 + 0.08 * Math.sin(t * 5)) * (Math.abs(Math.cos(t)) * 0.24 + 0.86)] }).pop();
    k.push().move(0, H * 0.36, 0); const on = (v: V3): V3 => { const t = v[0] / R; return [Math.sin(t) * (R - 1 + v[2]), v[1], Math.cos(t) * (R - 1 + v[2])]; }; k.paint(green).ink(circle(11, 18), 1.3, { closed: true, z: 0.2, lift: on, step: 5 }).ink([[-7, -1], [0, 4.4], [7, -1]], 1.6, { z: 0.2, lift: on, step: 4 }).ink([[-5, -5], [5, -5]], 1.2, { z: 0.2, lift: on, step: 4 }); k.pop(); pour(R - 6, 9 + (H - 20) * full);
  } else if (kind === 4) {                                                        // made at school. You can see how.
    const c = paint(0x6f8f96), lump = (r: number, y: number, a: number) => r * (1 + 0.035 * Math.sin(a * 2 + y * 0.05) + 0.022 * Math.sin(a * 5 - y * 0.11)) - 3.2 * Math.max(0, Math.sin(a * 6 + Math.floor(y / 27) * 2.1)) ** 4 * (y > 12 && y < H - 12 ? 1 : 0); k.paint(c).spin([[1e-3, 0], [R - 6, 0], [R - 1, 5], [R + 1, 18], [R - 1, 27], [R + 2, 40], [R - 1, 54], [R + 1, 68], [R, H - 3], [R - 3, H], [R - 6, H - 3], [R - 7, 12], [1e-3, 8]], 30, { shape: lump, lift: p => [p[0], p[1] + (p[1] > H - 6 ? 3.4 * Math.sin(Math.atan2(p[2], p[0]) * 2 + 0.6) : 0), p[2]], tint: p => p[1] < 5 ? 0xb07a55 : blend(0x6f8f96, 0x466872, 0.5 + 0.5 * Math.sin(p[1] * 0.4 + p[0] * 0.1)) });
    handle([[R - 2, H - 20, 1], [R + 15, H - 12, 3], [R + 22, H * 0.52, 1], [R + 15, H * 0.3, -2], [R - 1, H * 0.3, 0]], 6.6, 5); k.push().move(0, 32, 0); const on = (v: V3): V3 => { const t = v[0] / R; return [Math.sin(t) * (R + 1.4 + v[2]), v[1], Math.cos(t) * (R + 1.4 + v[2])]; }; k.paint(paint(0xe6d9b2)).ink(curve([[-15, 6], [-6, 15], [8, 13], [13, 3], [6, -5], [-8, -4]], 3, true), 2.4, { closed: true, z: 0.4, lift: on, step: 4 }).ink([[-2, -5], [-3, -14]], 2.2, { z: 0.4, lift: on, step: 4 }).ink([[5, -5], [6, -14]], 2.2, { z: 0.4, lift: on, step: 4 }).ink([[12, 7], [22, 5]], 2.2, { z: 0.4, lift: on, step: 4 }); k.pop(); pour(R - 7, 9 + (H - 22) * full);
  } else {                                                                        // lost its handle, given a jumper
    const c = paint(0xd8cdb8); k.paint(c).spin([[1e-3, 1], [R - 6, 0], [R - 2, 3], [R, 12], [R, H - 2], [R - 2, H], [R - 4.4, H - 2], [R - 5, 10], [1e-3, 6]], seg); const wool = [0x53707a, 0x7a4a52, 0x7a4a52, 0xc79a4a, 0x7a4a52, 0x7a4a52, 0x53707a, 0x53707a, 0xc79a4a, 0x7a4a52, 0x53707a], n = 66; const y0 = 10, up = 5.6, sides: V2[] = [[R + 0.4, y0], [R + 2.6, y0 + 0.8], ...wool.slice(1).map((_, i): V2 => [R + 2.9, y0 + up * (i + 1)]), [R + 2.6, y0 + up * wool.length - 0.8], [R + 0.4, y0 + up * wool.length]], row = wool.map(c => cloth(c)); k.spin(sides, n, { paint: r => row[clamp(r - 1, 0, row.length - 1)], shape: (r, _y, a) => r > R + 1 ? r + (Math.round(-a / TAU * n) % 3 ? 0.75 : -1.5) : r, lift: p => [p[0], p[1] + 0.5 * Math.sin(Math.atan2(p[2], p[0]) * 3), p[2]] });
    for (const y of [24, 58]) { k.paint(S.walnut).push().move(R + 3.8, y, 0).turned([-0.6, 0, 0], [1, 0, 0], [[0, 7.4], [1.6, 7.4], [2.4, 6.4], [2, 4], [1.8, 1e-3]], 14); k.paint(S.page).push().turn(Math.PI / 2).ink([[-2, -2], [2, 2]], 0.9, { z: 1.9 }).ink([[-2, 2], [2, -2]], 0.9, { z: 1.9 }).pop().pop(); }
    k.paint({ ...S.old, c: 0xa69a86 }).push().turn(0.5); k.pop(); pour(R - 5, 7 + (H - 16) * full);
  }
  k.anchor('lip', 0, H, R - 2).anchor('grip2', -R, H * 0.5, 0).anchor('rest', 0, 0, 0).pop(); return k.finish({ shade: 0.75, stand: true, crease: 44 });
}

/** Water, and how upset it is. `phase` goes round once a wave. */
export function glassWater(o?: Options): Mesh { const k = new Shop(101); surface(k, 31.4, clamp(num(o, 'ripple', 0)), num(o, 'phase', 0)); k.anchor('rest', 0, 0, 0); return k.finish({ shade: 0, crease: 70 }); }
function surface(k: Shop, R: number, ripple: number, phase: number) {
  const rings = ripple > 0 ? 15 : 3, seg = ripple > 0 ? 28 : 22, h = (r: number) => ripple * 2.3 * Math.cos((r / 7.4 - phase) * TAU) * Math.exp(-r / 34) * (1 - 0.25 * ease(R * 0.7, R, r)) + 0.9 * ease(R - 4, R, r);
  const prof: V2[] = Array.from({ length: rings + 1 }, (_, i) => { const r = R * (1 - i / rings); return [Math.max(1e-3, r), h(r)]; }); k.paint(S.water).spin(prof, seg, { tint: p => { const r = Math.hypot(p[0], p[2]), s = (h(r + 0.6) - h(r - 0.6)); return blend(blend(0x7da5a4, 0xd6e4dc, clamp(0.5 + s * 1.5)), 0x54807f, ease(R * 0.86, R, r) * 0.7); } });
}
/** A glass of water by the bed, or on the piano, telling you about the trains. */
export function glass(o?: Options): Mesh {
  const k = new Shop(100), R = 35, H = 104, seg = 24, level = clamp(num(o, 'full', 0.66)), y = 9 + (H - 22) * level, r = (q: number) => mix(28.5, R, q / H); k.push().move(0, -H * 0.5, 0);
  k.paint({ c: 0xa9c6c2, m: M.glass, vary: 0 }); const out: V2[] = [[r(0) - 1.5, 0.6], [r(2), 3], [r(24), 24], [r(66), 66], [r(H), H - 1]]; k.spin(out, seg, { inside: true, tint: p => blend(0x86a9a6, 0xc9dcd6, ease(0, H, p[1])) });
  k.paint({ c: 0xb4cbc6, m: M.glass, vary: 0 }).spin([[r(H), H - 1.4], [r(H) - 0.4, H], [r(H) - 2, H], [r(H) - 2.4, H - 1.4]], seg).spin([[1e-3, 6.4], [r(0) - 5, 6.4], [r(0) - 2.4, 4], [r(0) - 1.4, 0.8], [r(0) - 4, 0], [1e-3, 1.4]].reverse() as V2[], seg);
  if (!o?.empty) { k.paint(S.water).spin([[r(7) - 2.6, 7], [r(y) - 2.6, y]], seg, { inside: true, tint: p => blend(0x5e8a88, 0x9dbfb9, ease(6, y, p[1])) }); k.push().move(0, y, 0); surface(k, r(y) - 2.4, clamp(num(o, 'ripple', 0)), num(o, 'phase', 0)); k.pop(); k.paint({ c: 0xcfe2dc, m: M.glass, vary: 0 }).spin([[r(y) + 0.1, y - 0.5], [r(y) + 0.1, y + 0.6]], seg); }
  // And a lip print.
  k.paint({ c: 0xc79a92, m: M.paint, vary: 0 }); const lip = (v: V3): V3 => { const t = -0.35 + v[0] / R; return [Math.sin(t) * (R + 0.2), H - 7 + v[1], Math.cos(t) * (R + 0.2)]; }; k.ink(curve([[-9, 2.4], [-4, 4.4], [0, 3.2], [4, 4.4], [9, 2.4]], 2), 1, { z: 0, lift: lip, soft: 0.4 }); k.ink(curve([[-7, 0.4], [0, -2], [7, 0.4]], 3), 0.8, { z: 0, lift: lip, soft: 0.5 });
  k.anchor('water', 0, y, 0).anchor('lip', 0, H, R).anchor('rest', 0, 0, 0).pop(); return k.finish({ shade: 0, crease: 46 });
}
