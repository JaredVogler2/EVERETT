// Things that make a noise on purpose, and what gets hit with what.
import { flag } from './art.ts';
import type { Options } from '../pieces/index.ts';
import { sparrow } from './birds.ts';
import { tagged, wood, wool, noise, S, recolor, TAPE, num, paint } from './stuff.ts';
import { M, Shop, TAU, arc, blend, circle, clamp, curve, curve3, ease, gather, mix, oblong, type Mesh, type Paint, type V2, type V3 } from './shop.ts';

const BLUE = TAPE;

// ---- the spinner, before and after -------------------------------------------------

const RIM = 121, NOSE = 268;
/** How far out the skin of it is, at a height above the rim. There's one good dent. Both versions have it. */
function dented(y: number, a: number): number {
  const t = clamp(y / NOSE), r = RIM * Math.pow(Math.max(0, 1 - Math.pow(t, 1.72)), 0.72), d = Math.atan2(Math.sin(a + 1.05), Math.cos(a + 1.05)) * r, v = y - 164, q = (d * 0.9 + v * 0.35) / 40, w = (v * 0.9 - d * 0.35) / 25, g = Math.exp(-(q * q + w * w));
  const e = Math.atan2(Math.sin(a + 2.1), Math.cos(a + 2.1)) * r / 17, f = (y - 88) / 13; return r - 15 * g * (1 - 0.06 * Math.cos(q * 5)) - 4 * Math.exp(-(e * e + f * f));
}
const LEVELS = [0, 5, 28, 52, 64, 78, 92, 108, 124, 134, 143, 152, 160, 168, 177, 187, 199, 214, 232, 248, 260, 266.5], CUT = (i: number) => i % 18 < 4;
/** Polished metal is mostly a picture of the room: dark where it looks along the floor, bright where it looks up. */
const bare = (y: number) => RIM * Math.pow(Math.max(0, 1 - Math.pow(clamp(y / NOSE), 1.72)), 0.72), room = (y: number, fall: number) => { const slope = clamp(fall / 8, -0.4, 2.4), s = Math.atan(slope) / 1.3; return blend(blend(0x2f373b, 0x959d9e, ease(0.03, 0.2, s)), blend(0x4d5659, 0xa9b0af, ease(0.62, 0.95, s)), clamp(ease(0.24, 0.5, s) + 0.12 * Math.sin(y * 0.9))); }, shine = (y: number, a: number) => blend(room(y, bare(y - 4) - bare(y + 4)), room(y, dented(y - 4, a) - dented(y + 4, a)), 0.3);
/** The nose of a propeller. Somebody stood a ladder on it. */
export function spinner(o?: Options): Mesh {
  const k = new Shop(130), seg = 36, al: Paint = { ...S.bright, c: 0xced3d2, vary: 0 }, tint = (p: V3) => shine(p[1], -Math.atan2(p[2], p[0])), inner: Paint = { ...S.dull, c: 0x7d8584 }, bath = o?.state === 'bath', lean = 0.12; k.push(); if (bath) k.roll(lean).pitch(Math.PI).move(0, -NOSE, 0); else k.move(0, -110, 0);
  const at = (y: number, i: number, off = 0): V3 => { const a = -i / seg * TAU, r = Math.max(0.6, dented(y, -a) + off); return [r * Math.cos(a), y, r * Math.sin(a)]; }, rings = (off: number) => LEVELS.map(y => Array.from({ length: seg }, (_, i) => at(y, i, off))), hole = (r: number, i: number) => r < 4 && CUT(i) ? null : undefined;
  k.paint(al).loft(rings(0), { around: true, paint: hole, caps: 'last', tint });
  k.paint(inner).loft([0, 64, 100, 140, 180, 220, 250, 265].map(y => Array.from({ length: seg / 2 }, (_, i) => at(y, i * 2, -2.2))), { around: true, paint: (r, i) => r < 1 && i % 9 < 2 ? null : undefined, inside: true, caps: 'last' });
  // The two places the blades came through, with their edges turned.
  k.paint({ ...al, c: 0xe3e6e2 }); for (const s of [0, 18]) { const p: V3[] = [...[0, 5, 28, 52].map(y => at(y, s, -1)), ...[0, 1, 2, 3, 4].map(i => at(64, s + i, -1)), ...[52, 28, 5, 0].map(y => at(y, s + 4, -1))]; k.wire(p, 1.7, 5); }
  for (const s of [4, 22]) k.wire(Array.from({ length: 15 }, (_, i) => at(0, s + i, -1)), 1.7, 5);
  for (let i = 0; i < seg; i += 2) if (!CUT(i) && !CUT(i - 1) && !CUT(i + 1)) { const a = i / seg * TAU, r = dented(12, a); k.push().turn(a + Math.PI / 2).move(0, 12, r - 0.3).paint({ ...S.steel, c: i === 12 ? 0xb58a45 : 0x9aa1a1 }).screw(3.2, i === 12 ? 'slot' : 'cross', i).pop(); }
  // It was balanced, once, by an expert with a wax pencil.
  const on = (a0: number, y0: number) => (p: V3): V3 => { const a = a0 + p[0] / 100, y = y0 + p[1], r = dented(y, a) + 0.35; return [r * Math.sin(a + Math.PI / 2), y, r * Math.cos(a + Math.PI / 2)]; }; k.paint(paint(0x3a5a9c)); k.ink([[0, 0], [0, 26]], 2, { lift: on(-0.6, 84), soft: 0.4, step: 5 }).ink([[-6, 20], [0, 27], [6, 20]], 1.8, { lift: on(-0.6, 84), soft: 0.4, step: 4 });
  k.anchor('grip', -RIM + 14, 60, 0).anchor('grip2', RIM - 14, 60, 0).anchor('tip', 0, NOSE, 0);
  // The other way up, it's holding rain. Somebody's found it.
  if (bath) { const pool = Array.from({ length: seg }, (_, i): V3 => { let p: V3 = [0, 88, 0]; for (let q = 0; q < 7; q++) p = at(88 + p[0] * Math.tan(lean), i, -2.6); return p; }); k.paint(S.water).patch([[0, 88, 0], ...pool], [[0, 0], ...pool.map(([x, , z]): V2 => [x, z])], pool.flatMap((_, i) => [0, (i + 1) % seg + 1, i + 1]), { tint: p => blend(0x9dbdbb, 0x4f7473, ease(20, 92, Math.hypot(p[0], p[2]))) }); k.pop().push(); const a = -1.15, x = (RIM - 2) * Math.cos(a), z = (RIM - 2) * Math.sin(a), c = Math.cos(lean), s = Math.sin(lean); k.move(x * c - NOSE * s, x * s + NOSE * c + 1, z).turn(-2.1); sparrow(k); }
  // It won't stand on its nose by itself.
  k.pop(); if (bath) k.paint({ c: 0xb79f72, m: M.rope, vary: 0.08 }).hoop(62, 13, 24, 20, 6).hoop(76, 13, 3, 22, 6).wire(curve3([[40, 3, 66], [66, 2, 72], [96, 3, 62], [122, 3, 34]], 2), 11.6, 6);
  return k.finish({ shade: 0.8, crease: 34, stand: !o?.held, wear: [{ at: [0, 158, 0], r: 26, c: 0xe9ebe6, k: 0.5 }] });
}
/** The same one, the other way up. The blade slots have been let in with sheet, and there's a goat on it. */
export function spinnerDrum(o?: Options): Mesh {
  const k = new Shop(131), seg = 36, few = [0, 28, 64, 92, 116, 138, 152, 164, 176, 190, 210, 232, 252, 264], al: Paint = { ...S.bright, c: 0xb9bfbd, vary: 0 }, tint = (p: V3) => blend(shine(p[1], -Math.atan2(p[2], p[0])), 0x8f9694, 0.3), dull: Paint = { ...S.steel, c: 0x8d9797 }, cord = { c: 0xd9ccaa, m: M.rope, vary: 0.05 } as Paint; k.push().size(1, -1, 1).move(0, -92, 0);   // rim up, nose down
  const at = (y: number, i: number, off = 0): V3 => { const a = -i / seg * TAU, r = Math.max(0.6, dented(y, -a) + off); return [r * Math.cos(a), y, r * Math.sin(a)]; }; k.paint(al).loft(few.map(y => Array.from({ length: seg }, (_, i) => at(y, i))), { around: true, caps: 'last', tint });
  for (const s of [0, 18]) {
    const lat = [6, 30, 52, 74], lon = [-0.7, 0.6, 2, 3.4, 4.7]; k.paint(dull).patch(lat.flatMap(y => lon.map(i => at(y, s + i, 1.3))), lat.flatMap(y => lon.map((i): V2 => [i * 21, y])), lat.slice(1).flatMap((_, r) => lon.slice(1).flatMap((_, c) => { const a = r * 5 + c; return [a, a + 1, a + 6, a, a + 6, a + 5]; }))); k.paint({ ...S.steel, c: 0xaeb5b2 });
    for (const [y, i] of [[12, -0.4], [32, -0.4], [52, -0.4], [69, -0.4], [69, 1.1], [69, 2.9], [69, 4.4], [52, 4.4], [32, 4.4], [12, 4.4]] as V2[]) { const p = at(y, s + i, 1.2), a = Math.atan2(p[0], p[2]); k.push().move(...p).turn(a).screw(2.4, 'rivet', 0, 5).pop(); }
  }
  // Hoop, skin, cord. The skin came with its own markings.
  const skin: Paint = { c: 0xe2cfa6, m: M.skin, vary: 0 }, R = RIM + 3; k.paint(skin).spin([[R + 2.5, 20], [R + 3, 4], [R + 1, -2.4], [R - 3, -4.4], [R - 12, -4.2], [R * 0.66, -2.8], [R * 0.34, -2.2], [1e-3, -1.9]].reverse() as V2[], 32, { inside: false, shape: (r, y, a) => y > 18 ? r + 1.6 * Math.sin(a * 11) + 1.2 * Math.sin(a * 7 + 1) : r, lift: p => p[1] > 18 ? [p[0], p[1] + 3 * Math.sin(Math.atan2(p[2], p[0]) * 9), p[2]] : p, tint: p => { const n = Math.sin(p[0] * 0.05 + 1) * Math.cos(p[2] * 0.043) + 0.6 * Math.sin(p[0] * 0.021 - p[2] * 0.034 + 2), hit = Math.max(Math.exp(-((p[0] - 34) ** 2 + (p[2] - 22) ** 2) / 900), Math.exp(-((p[0] + 40) ** 2 + (p[2] - 16) ** 2) / 800)); return blend(blend(0xe2cfa6, 0xb58c5c, clamp(n * 0.9 - 0.35) * 0.8), 0xf6ecd4, p[1] < 0 ? hit * 0.85 : 0); } });
  k.paint({ ...S.walnut, c: 0x5d3c28 }); k.hoop(R + 5.6, 4.6, 13, 32, 5); k.paint(cord).hoop(dented(124, 2) + 3, 3.4, 124, 28, 4, { shape: (r, _y, a) => r - dented(124, 2) + dented(124, a) });
  const n = 18; for (let i = 0; i < n; i++) { const p = (j: number, y: number, r: number): V3 => { const a = j / n * TAU; return [r * Math.cos(a), y, r * Math.sin(a)]; }, a = p(i, 9, R + 9.6), b = p(i + 0.5, 124, dented(124, -(i + 0.5) / n * TAU) + 6), c = p(i + 1, 9, R + 9.6), m = (q: V3, w: V3, t: number): V3 => { const x = mix(q[0], w[0], t), z = mix(q[2], w[2], t), y = mix(q[1], w[1], t), l = Math.hypot(x, z), want = Math.max(l, dented(y, -Math.atan2(z, x)) + 3); return [x / l * want, y, z / l * want]; }; k.paint(cord).wire([a, m(a, b, 0.5), b, m(b, c, 0.5), c], 1.7, 4); if (i % 3 === 0) { const t = m(a, b, 0.55), h = Math.atan2(t[0], t[2]); k.push().move(...t).turn(h).roll(0.12).paint(recolor(S.walnut, i === 6 ? 0xc79a4a : 0x8a5c38)).turned([-13, 0, 3], [13, 0, 3], [[0, 3], [3, 4.6], [23, 4.6], [26, 3]], 7, { caps: true }).pop(); } }
  k.paint({ ...S.felt, c: 0x4f6d7a }).loft([-1, 0, 1].map(j => { const c = at(56, 9 + j * 0.9, 9); return Array.from({ length: 6 }, (_, q): V3 => { const t = q / 6 * TAU; return [c[0] + Math.cos(t) * 2, c[1] + Math.sin(t) * 11, c[2] - 2 * j]; }); }));
  k.anchor('skin', 0, -3, 0).anchor('hitL', -40, -3, 16).anchor('hitR', 34, -3, 22).anchor('grip', -RIM + 10, 70, 0).anchor('grip2', RIM - 10, 70, 0).pop();
  // It lives in a ring of old mooring line, because of the shape of it.
  if (num(o, 'stand', 1) > 0.5) { k.push().move(0, 92 - NOSE + 24, 0); k.paint({ c: 0xb79f72, m: M.rope, vary: 0.08 }); k.hoop(62, 13, 0, 20, 6).hoop(76, 13, -21, 22, 6).wire(curve3([[40, -21, 66], [66, -22, 72], [96, -21, 62], [122, -21, 34]], 2), 11.6, 6).pop(); }
  return k.finish({ shade: 0.8, crease: 36, stand: true });
}
/** Hickory. There's a dent for each time he's been told to keep it down. */
export function sticks(o?: Options): Mesh {
  const k = new Shop(132 + Math.round(num(o, 'which', 0))), wood = { ...S.ash, c: 0xd3b27e }, prof: V2[] = [[0, 5], [2, 7], [40, 7.1], [150, 7.2], [262, 7], [300, 6.4], [345, 4.4], [368, 3.1], [377, 2.9], [380, 4.6], [386, 5.6], [393, 4.9], [397, 2.4]]; k.paint(wood).turned([-104, 0, 0], [293, 0, 0], prof, 10, { caps: true, tint: p => blend(0xd3b27e, 0x9c7a50, ease(120, 0, p[0]) * 0.5) });
  for (let i = 0; i < 6; i++) { const x = -92 + i * 21; k.paint({ ...BLUE, c: [0x3c6f8f, 0x46799b, 0x35658a][i % 3] }).turned([x, 0, 0], [x + 24, 0, 0], [[0, 7.5], [0.8, 8.1], [23, 7.8]], 10, { shape: (s, r, t) => [s + Math.sin(t) * 2.4, r] }); }
  // Where it meets the rim.
  for (let i = 0; i < 26; i++) { const x = 168 + (k.rand() + k.rand()) * 38, t = (k.rand() - 0.5) * 2.4 + (o?.which ? 0.4 : 0), r = (x < 196 ? 7 : mix(7, 5, (x - 196) / 45)) - 0.12; k.paint({ ...wood, c: i % 2 ? 0x86633f : 0xead2a4, vary: 0 }); const w = 1.4 + k.rand() * 2.4, h = 0.24 + k.rand() * 0.3; k.patch([[0, -h], [w, -h * 0.4], [w * 1.5, h * 0.7], [w * 0.4, h]].map(([u, v]): V3 => [x + u, Math.cos(t + v) * (r + 0.25), Math.sin(t + v) * (r + 0.25)]), [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3], { both: true }); }
  k.anchor('tip', 288, 0, 0).anchor('butt', -104, 0, 0); return k.finish({ shade: 0.4, crease: 40 });
}

/** Three times round the block and out of the top. One of the buttons came off a coat. */
export function tuba(o?: Options): Mesh {
  if (o?.cased) return tubaCase(o);
  const k = new Shop(134), b: Paint = { ...S.brass, c: 0xc79b48, vary: 0 }, bare: Paint = { ...S.brass, c: 0xa88050, vary: 0 }, si: Paint = { ...S.nickel, c: 0xc2c1b6 }, ferrule = (p: V3, d: V3, r: number, h = 16) => k.paint(si).turned(p, [p[0] + d[0], p[1] + d[1], p[2] + d[2]], [[-h / 2, r + 0.4], [-h / 2 + 1.6, r + 2.6], [h / 2 - 1.6, r + 2.6], [h / 2, r + 0.4]], 13); k.push();
  // Bell. Somebody once sat down.
  const bell: V2[] = [[-300, 63], [-200, 65], [-80, 68], [40, 73], [140, 81], [220, 94], [290, 114], [340, 138], [372, 164], [392, 190], [398, 200]], cx = (y: number) => mix(-104, -52, ease(-300, 400, y)), sag = (y: number, a: number) => y > 300 ? 10 * Math.sin(a * 2 + 0.7) * ease(300, 398, y) + 5 * Math.exp(-((a - 1.2) ** 2) * 12) * ease(330, 398, y) : 0;
  const ring = (y: number, r: number): V3[] => Array.from({ length: 24 }, (_, i): V3 => { const a = i / 24 * TAU; return [cx(y) + r * Math.cos(a), y + sag(y, a), -r * Math.sin(a) - 8]; }); k.paint(b).loft(bell.map(([y, r]) => ring(y, r)), { around: true, tint: p => blend(b.c, bare.c, Math.exp(-((p[1] + 60) ** 2) / 9000) * clamp(p[2] / 40) * 0.9) });
  k.paint({ ...b, c: 0xd9b05e }).loft([ring(398, 200), ring(402, 199), ring(400, 195)], { around: true }); k.paint({ ...b, c: 0xb58a3c }).loft([...bell].reverse().slice(0, 8).map(([y, r]) => ring(y + (y > 390 ? 2 : 0), r - 4)), { around: true, tint: p => blend(0x4a3216, 0xc79b48, ease(100, 380, p[1])) });
  // Round the bottom, up the far side, over, and down the middle.
  const bow = curve3([[-104, -298, -8], [-98, -372, -6], [-50, -428, 0], [20, -436, 4], [86, -404, 6], [116, -334, 6], [122, -250, 6], [124, -60, 6], [122, 100, 6], [112, 168, 4], [76, 206, 0], [38, 178, -4], [28, 110, -6], [26, -60, -4], [26, -220, 0], [38, -290, 12], [70, -300, 40], [84, -250, 58]], 2); k.paint(b).pipe(bow, t => t < 0.34 ? mix(63, 47, t / 0.34) : t < 0.72 ? mix(47, 31, (t - 0.34) / 0.38) : mix(31, 14, (t - 0.72) / 0.28), 12, { tint: p => p[1] < -424 ? 0x9a7a44 : undefined });
  ferrule([-104, -286, -8], [0, 1, 0], 63); ferrule([121, -262, 6], [0, 1, 0], 48); ferrule([122, 104, 6], [0, 1, 0], 41); ferrule([28, 104, -6], [0, 1, 0], 33); k.paint({ ...b, c: 0xb18c50 }).push().move(-20, -452, 2).turned([-54, 0, 0], [54, 0, 0], [[0, 4], [4, 7], [104, 7], [108, 4]], 8, { caps: true }).pop();
  // The machine. Four across, worked from above with the right hand.
  for (let i = 0; i < 4; i++) {
    const x = -34 + i * 37, z = 84 - i * 3; k.paint(si).turned([x, -120, z], [x, 60, z], [[0, 13], [3, 17], [14, 17], [16, 15.6], [160, 15.6], [162, 17.4], [174, 17.4], [180, 6]], 10, { caps: 'first' }); k.paint(b).turned([x, 60, z], [x, 92, z], [[0, 2.6], [20 - i * 2, 2.6]], 5);
    if (i !== 2) k.paint(si).turned([x, 78 - i * 2, z], [x, 88, z], [[0, 8], [6, 10]], 10, { caps: 'first' }).paint({ c: 0xeee8da, m: M.paint, vary: 0 }).turned([x, 84 - i * 2, z], [x, 90, z], [[0, 9.4], [1.3, 1e-3]], 10);
    else k.paint(paint(0x3d4a5e)).push().move(x, 76, z).pitch(-Math.PI / 2).plate(circle(12, 14), 3.4, { z: 0, bevel: 1, holes: [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([u, v]) => circle(1.3, 6, u, v)) }).pop();
    if (i < 3) k.paint(b).pipe(curve3([[x + 4, 30 - i * 26, z + 12], [x + 4, 34 - i * 26, z + 34], [x + 4, 8 - i * 34, z + 42], [x + 4, -52 - i * 12, z + 38], [x + 4, -58 - i * 12, z + 12]], 2), () => 8, 7);
  }
  k.paint(b); for (const y of [-6, -84]) k.turned([-34, y, 84], [78, y, 75], [[0, 9], [112, 9]], 8); k.pipe(curve3([[78, -84, 75], [104, -92, 72], [96, -160, 64], [84, -250, 58]], 3), () => 11, 8);
  // To his mouth.
  k.pipe(curve3([[-34, -6, 84], [-70, 0, 82], [-92, 60, 78], [-86, 150, 84], [-40, 208, 104], [24, 222, 122], [66, 214, 136]], 3), t => mix(9.6, 6.6, t), 8); k.paint(si).turned([60, 215, 134], [118, 203, 155], [[0, 6.6], [2, 7.6], [30, 8.4], [38, 12], [48, 17], [54, 19.6], [57, 19], [55, 14], [46, 6]], 14); k.paint(BLUE).turned([60, 215, 134], [118, 203, 155], [[8, 8.6], [9, 9.2], [22, 9.4], [23, 8.8]], 12);
  // A clip for the music, with some in it.
  k.paint(si).wire([[-34, 58, 84], [-58, 92, 92], [-58, 128, 92]], 1.8, 5); k.paint(S.page).push().move(-58, 146, 92).turn(-0.24).roll(0.05).drape(1, 1, (u, v): V3 => [mix(-46, 46, u), mix(-26, 34, v), 0], { both: true }).paint(S.ink); for (let s = 0; s < 3; s++) { for (let l = 0; l < 4; l++) k.ink([[-41, 26 - s * 18 - l * 2.4], [41, 26 - s * 18 - l * 2.4]], 0.35, { z: 0.1, step: 99 }); for (let i = 0; i < 6; i++) k.fill(circle(1.7, 5, -34 + i * 13 + k.rand() * 4, 26 - s * 18 - k.rand() * 8), 0.2); } k.pop();
  k.paint(si); for (const [p, q] of [[[-46, -40, -6], [2, -40, -4]], [[46, 40, -4], [84, 40, 4]], [[-40, -200, -4], [4, -200, 0]], [[50, -160, 2], [80, -160, 6]]] as [V3, V3][]) k.wire([p, q], 4, 6);
  k.anchor('grip', 122, -40, 40).anchor('grip2', 20, 90, 84).anchor('mouth', 118, 203, 155).anchor('bell', -52, 400, -8).pop(); return k.finish({ shade: 0.85, crease: 42, cell: 13 });
}
/** The bag it goes about in. Its knees have been patched, being the only part that touches the ground. */
export function tubaCase(o?: Options): Mesh {
  const k = new Shop(135), can: Paint = { c: 0x4a5548, m: M.cloth, vary: 0.02 }, trim: Paint = { c: 0x6a4a34, m: M.paint, vary: 0.05 }, web: Paint = { c: 0x2f3532, m: M.cloth, vary: 0.02 }; k.push();
  // Section by section: half width, half depth, centre x, squareness.
  const sec: [number, number, number, number, number][] = [[-452, 86, 70, 4, 0], [-446, 118, 96, 4, 0.2], [-420, 150, 118, 6, 0.3], [-330, 172, 126, 8, 0.35], [-180, 178, 128, 8, 0.35], [-20, 172, 124, 4, 0.3], [120, 168, 122, -8, 0.2], [210, 178, 134, -28, 0.1], [290, 196, 168, -44, 0], [350, 214, 200, -52, 0], [396, 218, 212, -54, 0], [414, 210, 206, -54, 0], [424, 180, 176, -54, 0], [420, 90, 88, -54, 0]];
  const pt = (s: number, a: number): V3 => { const i = clamp(Math.floor(s), 0, sec.length - 2), t = s - i, [y, w, d, x, q] = sec[i].map((v, j) => mix(v, sec[i + 1][j], t)), c = Math.cos(a), n = Math.sin(a), p = 1 - 0.28 * q; return [x + Math.sign(c) * Math.abs(c) ** p * w * (1 + 0.018 * Math.sin(y * 0.033 + a * 3)) + (y > 100 && y < 260 ? 5 * Math.sin(a * 5 + y * 0.05) : 0), y + 3 * Math.sin(a * 4 + y), -Math.sign(n) * Math.abs(n) ** p * d * (1 + 0.026 * Math.sin(y * 0.027 + a * 4 + 1))]; };
  k.paint(can).loft(sec.map((_, i) => Array.from({ length: 28 }, (_, j) => pt(i, j / 28 * TAU))), { caps: true, around: true });
  const line = (p: V3[], c: Paint, r: number) => k.paint(c).wire(p, r, 5), up = (a: number, s0: number, s1: number, n: number, off = 1): V3[] => Array.from({ length: n + 1 }, (_, i) => { const p = pt(mix(s0, s1, i / n), a), l = Math.hypot(p[0], p[2]); return [p[0] * (1 + off / l), p[1], p[2] * (1 + off / l)]; });
  line(up(0, 1, 12, 14), trim, 3.4); line(up(Math.PI, 1, 12, 14), trim, 3.4); line([...Array.from({ length: 25 }, (_, i) => pt(10.5, i / 24 * TAU))].map(p => [p[0] * 1.01, p[1], p[2] * 1.01] as V3), trim, 3.6);
  // Zip down the front, and the tag he's put on so he can find it with gloves on.
  const zip = up(-1.32, 2, 11.4, 16, 1.5); line(zip, S.dull, 3); const z = zip[14]; k.push().move(z[0], z[1], z[2] + 3).paint(S.brass).plate(oblong(7, 13, 2, 1, 0, -7), 2, {}).pop(); line([[z[0], z[1] - 12, z[2] + 4], [z[0] + 6, z[1] - 30, z[2] + 9], [z[0] + 1, z[1] - 52, z[2] + 5]], paint(0xc79a4a), 2.6);
  // Straps and handles.
  const strap = (p: V3[], w: number, c = web) => k.paint(c).ribbon(curve3(p, 4), w * 2, 2.6);
  strap([[178, 40, 40], [206, 10, 40], [212, -50, 40], [208, -110, 40], [182, -140, 40]], 15); k.paint(trim).turned([213, -20, 40], [211, -84, 40], [[0, 6], [4, 9], [60, 9], [64, 6]], 9, { caps: true }); strap([[-168, 150, 20], [-190, 60, 24], [-196, -80, 24], [-186, -220, 22], [-168, -300, 16]], 17); strap([[-186, 232, 6], [-206, 266, 8], [-214, 306, 8], [-222, 344, 4]], 13);
  // Knees.
  for (const [a, c] of [[-1.05, 0x8a7d62], [-2.0, 0x6d7f84]] as const) { const f = (u: number, v: number): V3 => { const p = pt(mix(1.4, 3.05, v), a + mix(-0.36, 0.36, u)), l = Math.hypot(p[0], p[2]); return [p[0] * (1 + 2 / l), p[1], p[2] * (1 + 2 / l)]; }; k.paint({ ...can, c }).drape(4, 4, f); k.paint(paint(0xd9ccaa)); for (let i = 0; i < 28; i++) { const e = (i / 28 * 4), s = Math.floor(e), t = e - s, [u, v] = ([[t, 0.03], [0.97, t], [1 - t, 0.97], [0.03, 1 - t]] as V2[])[s], p = f(u, v), q = f(clamp(u + (s % 2 ? 0 : s ? -0.07 : 0.07)), clamp(v + (s % 2 ? (s === 1 ? 0.07 : -0.07) : 0))); k.wire([[p[0] * 1.012, p[1], p[2] * 1.012], [q[0] * 1.012, q[1], q[2] * 1.012]], 0.9, 3); } }
  k.push().move(218, -118, 46).roll(0.2).turn(1.1); k.paint(S.buff).plate([[-15, 0], [-15, -40], [15, -40], [15, 0], [7, 10], [-7, 10]], 0.8, { holes: [circle(2.4, 7, 0, 2)] }).paint(S.ink).scrawl(-11, -14, 22, 6, 1, { z: 0.6 }).scrawl(-11, -26, 18, 6, 1, { z: 0.6 }).pop(); line([[212, -108, 42], [216, -112, 45], [218, -116, 46]], paint(0xd9ccaa), 1);
  k.anchor('grip', 212, -52, 40).anchor('grip2', -196, -40, 24).pop(); return k.finish({ shade: 0.7, crease: 60, cell: 17, stand: true });
}

/** For a piano, not for a nail. The knob at the end came off a chest of drawers. */
export function tuningHammer(o?: Options): Mesh {
  const k = new Shop(136), st = { ...S.steel, c: 0xb3b8b6 };
  // On a table the socket and the rounded end of the handle both bear weight.
  if (o?.flat) k.roll(.098);
  k.paint({ ...S.walnut, c: 0x4a2f22 }).turned([-92, 0, 0], [58, 0, 0], [[0, 9], [6, 11.4], [30, 13.6], [64, 14.6], [100, 12.8], [134, 9], [150, 8]], 14, { caps: 'last' }); k.paint(recolor(S.beech, 0xd9b98a)).tone({ m: M.wood }).turned([-122, 0, 0], [-90, 0, 0], [[0, 5], [2, 11], [9, 16], [17, 16], [23, 11], [27, 7.4], [32, 8]], 14, { caps: 'first' }); k.paint(S.brass).turned([54, 0, 0], [70, 0, 0], [[0, 9], [2, 9.6], [12, 9], [16, 6]], 14, { caps: 'last' });
  k.paint(st).turned([68, 0, 0], [176, 0, 0], [[0, 5.4], [100, 5], [108, 6.4]], 10); k.turned([176, 16, 0], [170, -44, 0], [[0, 6], [2, 8.6], [20, 9], [24, 7.6], [30, 7.4], [32, 8.8], [56, 8.4], [59, 7.4]], 14, { caps: 'first' }); k.push().move(170.2, -43, 0).roll(-0.1).pitch(Math.PI / 2).paint(S.dark).fill(Array.from({ length: 16 }, (_, i): V2 => { const a = i / 16 * TAU, r = i % 2 ? 3.6 : 5.2; return [r * Math.cos(a), r * Math.sin(a)]; }), 0.4).pop();
  k.paint({ c: 0xb79f72, m: M.rope, vary: 0.06 }).coil([[20, 0, 0], [40, 0, 0]], 11.6, 1.1, 8, 4, 12); const whose = tagged(o); if (whose !== undefined) flag(k.push().move(98, 0, 0), whose, 34, 19, 5.2).pop(); k.anchor('tip', 170, -44, 0); return k.finish({ shade: 0.6, crease: 42 });
}
/** Struck on the same knee for forty years. */
export function tuningFork(): Mesh {
  const k = new Shop(137), st = { ...S.bright, c: 0xa9b2b3 }; const u: V2[] = [[8, 5.6], [18, 7.8], [98, 7.6], [98, 2.6], [22, 2.6], ...arc(2.6, Math.PI / 2, Math.PI * 1.5, 6, 22, 0).slice(1, -1), [22, -2.6], [98, -2.6], [98, -7.6], [18, -7.8], [8, -5.6], [5, -2.4], [5, 2.4]]; k.paint(st).plate(u, 5.2, { bevel: 0.8, tint: p => p[0] > 90 ? (p[1] > 0 ? 0x5f6f8c : 0x9aa3a4) : undefined }); k.turned([-32, 0, 0], [8, 0, 0], [[0, 1], [0.8, 3], [3, 4.2], [6, 3.4], [8, 2.2], [36, 2.4], [40, 3.4]], 9, { caps: true }); k.paint({ ...S.dull, c: 0x51595c }).text('A', 4.6, 13.4, -2.2, { weight: 0.8, z: 2.7 });
  k.paint({ c: 0x5f7f5a, m: M.cloth, vary: 0.03 }).coil([[-24.4, 0, 0], [-20, 0, 0]], 2.6, 0.8, 4, 4, 8).wire([[-21, 2.6, 1], [-18, 7, 3], [-22, 13, 4]], 0.7, 4).wire([[-21, 2.6, 1], [-25, 6, 3], [-30, 8, 5]], 0.7, 4); k.anchor('tip', 98, 5, 0).anchor('ball', -32, 0, 0); return k.finish({ shade: 0.4, crease: 40 });
}
export { gather };

/** It came out on the boat, on two poles and four people. Somebody's marked the keys, as far as the middle. The origin is the floor under whoever's playing. `stool: 1` if there's nothing there for them to sit on. */
export function piano(o?: Options): Mesh {
  const k = new Shop(139), oak = wood(0x5f3d28, 0.05), rub = 0x9a7048, W = 1080, H = 960, lift = 66, pole = wood(0xb48a58), rope: Paint = { c: 0xb9a57c, m: M.rope, vary: 0.05 }, tint = (p: V3) => blend(blend(0x5f3d28, 0x75503a, clamp(0.4 + noise(p[0] * 0.006 + p[2] * 0.01, p[1] * 0.02) * 0.5)), rub, ease(150, 60, p[1]) * 0.45);
  k.push().move(0, 0, 742).turn(Math.PI); k.paint(wood(0x9c8a6c, 0.1)); for (const z of [-140, 80]) k.block(1260, 24, 150, (z > 0 ? 24 : -30), 0, z, { r: 2, b: 2, n: 1 });
  for (const x of [-450, 450]) for (const z of [-140, 80]) { k.paint(S.oldBrass).block(34, 14, 34, x, 52, z, { r: 2, b: 1, n: 1 }).paint(S.dark).turned([x - 9, 40, z], [x + 9, 40, z], [[0, 14], [2, 17], [16, 17], [18, 14]], 10, { caps: true }); }
  // Two ends, a back, a bed for the keys, a panel at your knees and none at your eyes.
  for (const s of [-1, 1]) k.fine(200).paint(oak).push().move(s * (W / 2 - 17), 0, 0).turn(Math.PI / 2).plate([[190, lift], [190, H - 22], [-96, H - 22], [-100, 742], [-296, 700], [-310, 684], [-310, 590], [-290, 574], [-150, 560], [-104, 500], [-100, lift]], 34, { bevel: 2.4, tint: p => tint([p[2], p[1], p[0]]) }).pop().fine(0);
  k.fine(260).paint(wood(0x4a3324, 0.06)).block(W - 68, H - lift - 22, 22, 0, lift, -178, { r: 1, b: 1, n: 1 }).paint(oak).block(W - 68, 30, 250, 0, lift, -40, { r: 1, b: 1, n: 1, tint }).block(W + 26, 22, 316, 0, H - 22, -44, { r: 5, b: 3, n: 1, tint: p => blend(0x6b4630, 0x86603f, clamp(0.4 + noise(p[0] * 0.006, p[2] * 0.02) * 0.6)) }).block(W - 68, 30, 220, 0, 584, 190, { r: 1, b: 1, n: 1, tint }).block(W - 68, 44, 14, 0, 596, 306, { r: 3, b: 2, n: 1, tint }).block(W - 68, 446, 16, 0, 98, 66, { r: 1, b: 1, n: 1, tint }).fine(0); k.push().move(0, 320, 74.4); for (const s of [-1, 1]) k.paint(recolor(oak, 0x4a2f20)).ink(oblong(420, 330, 6, 2, s * 244, 0), 7, { closed: true, z: 0.4, step: 400 }).paint(recolor(oak, 0x6d4830)).ink(oblong(404, 314, 6, 2, s * 244, 0), 4, { closed: true, z: 0.6, step: 400 }); k.pop();
  k.push().move(0, 646, 98).pitch(-0.24).paint(oak).block(W - 70, 92, 12, 0, 0, 0, { r: 1, b: 2, n: 1, tint: p => tint([p[0], 700, p[2]]) }).pop();
  // Strings, felts and pins. You can see it thinking.
  k.push().move(0, 0, -120).paint({ c: 0x9a7a3e, m: M.metal, vary: 0.04 }).fill(oblong(W - 90, 210, 4, 2, 0, 828), 0).paint(S.dark).fill(oblong(W - 90, 80, 2, 1, 0, 700), 0.5).paint(S.oldBrass); for (let i = 0; i < 40; i++) k.fill(circle(4.6, 6, -478 + i * 24.5, 906 - (i % 3) * 17), 1.4); k.paint({ c: 0xb7a987, m: M.metal, vary: 0 }); for (let i = 0; i < 40; i++) k.ink([[-478 + i * 24.5, 900 - (i % 3) * 17], [-474 + i * 24.1, 690]], i < 14 ? 3.4 : 1.8, { z: 1, step: 999 }); k.pop(); for (let i = 0; i < 40; i++) k.paint(i % 9 === 4 ? S.page : { ...S.white, c: 0xd8cfba }).box(13, 34, 24, -474 + i * 24.1, 742 + (i === 11 ? -9 : 0), -92); k.paint(wood(0xb08a58)).box(W - 76, 14, 22, 0, 728, -90);
  // Five octaves. One of the whites is a bit of a crate.
  const step = 26.9, x0 = -17.5 * step, name = 'CDEFGAB'; for (let i = 0; i < 36; i++) { const x = x0 + i * step, own = i === 24; k.paint(own ? wood(0xcfa86c) : { c: 0xe9e2cc, m: M.paint, vary: 0.03 }).block(step - 1.2, own ? 15 : 17, 156, x, 616, 214, { r: 1, b: 1, n: 1 }); if (i < 35 && ![2, 6].includes(i % 7)) k.paint(paint(0x26221f, 0.02)).block(13.6, 13, 98, x + step / 2, 633, 186, { r: 1.4, b: 1.6, n: 1 }); if (i < 18) k.push().move(x + (i % 3 - 1), 633.2, 266 + (i * 5 % 4)).pitch(-Math.PI / 2).paint({ ...S.page, c: 0xdcc58e }).fill([[-8.6, -8], [8.4, -8.6], [8.8, 8], [-8.2, 8.4]], 0).paint(S.ink).text(name[i % 7], 11, 0, -5.4, { weight: 1.7, hand: 0.3, z: 0.3 }).pop(); }
  for (const x of [-46, 46]) k.paint(S.brass).push().move(x, 118, 74).pitch(0.12).block(30, 7, 84, 0, 0, 40, { r: 12, b: 2, n: 2 }).pop();
  // The poles are still lashed on. It has to go home again.
  for (const [z, y] of [[122, 530], [-214, 536]] as const) k.paint(pole).turned([-1150, y - 8, z], [1130, y + 6, z], [[0, 19], [12, 22], [2268, 21], [2280, 18]], 9, { caps: true, tint: p => blend(0xb48a58, 0x7a5a3a, ease(980, 1080, Math.abs(p[0])) * 0.7) });
  k.paint(rope); for (const x of [-404, 404]) { const c = Math.sign(x), a: V3[] = [[x, 560, 124], [x + 4 * c, 540, 150], [x, 510, 136], [x - 3 * c, 300, 86], [x, 74, 84], [x + 2 * c, 56, 60], [x, 56, -170], [x, 90, -196], [x + 3 * c, 500, -200], [x, 530, -242], [x, 566, -214]]; k.wire(curve3(a, 2), 6.4, 6); for (const [z, y] of [[122, 530], [-214, 536]] as const) for (let i = 0; i < 3; i++) k.wire(Array.from({ length: 10 }, (_, q): V3 => { const t = q / 9 * TAU; return [x - 16 + i * 13, y + Math.cos(t) * 26, z + Math.sin(t) * 26]; }), 5.6, 5); } k.pop();
  // Something to sit on, from the fish tables, and somebody's jumper.
  if (o?.stool) { const box: Paint = paint(0x7f9a9b, 0.05), bw = 400, bd = 290, bh = 452; for (const x of [-1, 1]) for (const z of [-1, 1]) k.paint(wood(0xa58a62, 0.08)).block(34, bh - 14, 34, x * (bw / 2 - 30), 0, z * (bd / 2 - 30), { r: 1, b: 1, n: 1 }); for (let i = 0; i < 4; i++) { const y = 8 + i * 108; for (const s of [-1, 1]) { k.paint(box).block(bw, 88, 13, 0, y, s * (bd / 2 - 7), { r: 1, b: 1.4, n: 1 }); k.block(13, 88, bd - 28, s * (bw / 2 - 7), y, 0, { r: 1, b: 1.4, n: 1 }); } } for (let i = 0; i < 3; i++) k.paint(box).block(bw + 4, 14, bd / 3 - 6, 0, bh - 14, (i - 1) * bd / 3, { r: 1, b: 1.4, n: 1 }); k.paint(wool(0x7a4a52)).block(300, 26, 236, 6, bh, 4, { r: 40, b: 11, n: 3 }).push().move(30, bh + 24, 16).turn(0.2).block(214, 13, 150, 0, 0, 0, { r: 30, b: 6, n: 3 }).pop(); }
  k.anchor('keys', 0, 634, 500).anchor('left', 230, 634, 490).anchor('rest', 0, 0, 0).anchor('grip', 0, 0, 0); return k.finish({ shade: 0.85, stand: true, crease: 42, cell: 26, rest: [0, 0, 0] });
}
