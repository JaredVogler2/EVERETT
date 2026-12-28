// Brass, steel and wood that other people have already worn to the shape of a
// hand. Keys, punches, spanners, and the things that hit other things.
import type { Options } from '../pieces/index.ts';
import { tagged, S, recolor, TAPE, num, paint } from './stuff.ts';
import { M, Shop, TAU, arc, blend, circle, clamp, curve, curve3, ease, gear, held, inset, mix, oblong, oval, shift, type Mesh, type Paint, type V2, type V3 } from './shop.ts';

const BLUE = TAPE;

/** Twenty-eight millimetres of brass. A boat on one side, and a number nearly rubbed off the other. */
export function token(o?: Options): Mesh {
  const k = new Shop(120), R = 14, T = 2.3, worn = clamp(num(o, 'worn', 0.6)), z = T / 2;
  const hi: Paint = { ...S.brass, v: 1, c: blend(0xd2a550, 0xe3bd6c, worn), vary: 0 };
  const low: Paint = { ...S.brass, v: 2, c: 0x7d5a2a, vary: 0 };
  const field: Paint = { ...low, c: 0xb4883d };
  // Struck a little off centre, then forty years of change.
  const rim = Array.from({ length: 40 }, (_, i): V2 => { const a = i / 40 * TAU, r = R * (1 + 0.006 * Math.sin(a * 3 + 1) - (Math.abs(a - 5.1) < 0.12 ? 0.03 : 0)); return [r * Math.cos(a), r * Math.sin(a)]; });
  k.push(); const ring = (q: number, y: number, dx = 0) => rim.map(([x, v]): V3 => [x * q + dx, v * q, y]);
  k.paint(hi).loft([ring(0.965, -z), ring(1, -z + 0.4), ring(1, z - 0.4), ring(0.965, z)], { around: true }).loft([ring(0.965, z), ring(0.87, z), ring(0.85, z - 0.42)], { around: true }).loft([ring(0.85, -z + 0.42), ring(0.87, -z), ring(0.965, -z)], { around: true });
  k.paint(field).fill(rim.map(([x, y]): V2 => [x * 0.852, y * 0.852]), z - 0.42, [], { tint: p => Math.hypot(p[0], p[1]) > 11 ? low.c : field.c }); k.push().turn(Math.PI).fill(rim.map(([x, y]): V2 => [-x * 0.852, y * 0.852]), z - 0.42, [], { tint: p => Math.hypot(p[0], p[1]) > 11 ? low.c : field.c }); k.pop();
  const raise = (p: V2[], h = 0.45, c = hi, base = z - 0.42) => k.paint(c).plate(p, h, { z: base, bevel: 0.22, back: false, edge: { ...c, c: blend(c.c, low.c, 0.35) } });
  // The Soonest, more or less: a long low hull, a house, a wheelhouse, a stack, and two lines of river.
  raise([[-10.2, -0.6], [-9, -3.4], [8.2, -3.4], [10.6, -0.2], [6.4, -0.9], [-8, -0.9]]); raise([[-6.6, -0.7], [5.2, -0.7], [4.6, 2.3], [-6.2, 2.3]], 0.36); raise([[-0.4, 2.3], [3.9, 2.3], [3.5, 5], [0, 5]], 0.42); raise([[-3.7, 2.3], [-2.1, 2.3], [-2.2, 6.2], [-3.6, 6.2]], 0.4);
  k.paint(low); for (let i = 0; i < 5; i++) k.fill(oblong(1.25, 1.2, 0.2, 1, -5.1 + i * 2.2, 0.9), z + 0.01); k.fill(oblong(2.4, 1.1, 0.2, 1, 1.8, 3.8), z + 0.03);
  k.paint(hi); for (const [y, x, w] of [[-5.4, -7.8, 15.4], [-7.6, -5.4, 10.6]] as const) k.ink(Array.from({ length: 9 }, (_, i): V2 => [x + w * i / 8, y + (i % 2 ? 0.5 : -0.4)]), 0.75, { z: z - 0.3 }); k.ink(curve([[-2.9, 7], [-4.8, 7.9], [-6.6, 7.6], [-8.2, 8.3]], 3), 0.7, { z: z - 0.32, soft: 0.4 });
  k.push().turn(Math.PI); k.paint({ ...hi, c: 0xc79b49 }).text('1', 12.5, 0, -6.2, { weight: 2.2, z: z - 0.36 }); k.ink(circle(10, 28), 0.5, { closed: true, z: z - 0.36 }); for (let i = 0; i < 12; i++) k.fill(circle(0.42, 6, 10.9 * Math.cos(i * TAU / 12), 10.9 * Math.sin(i * TAU / 12)), z - 0.36); k.pop();
  // A line somebody scratched across it so they'd know it again.
  k.paint(low).ink([[-9.6, 8.1], [-5.6, 10.3]], 0.35, { z: z - 0.4, soft: 0.5 }); k.pop(); return k.finish({ shade: 0.4, cell: 0.45, crease: 32 });
}
/** A cough-sweet tin with the crossing's change in it. */
export function tokenTin(o?: Options): Mesh {
  const count = clamp(Math.round(num(o, 'count', 9)), 0, 24), open = num(o, 'open', 1) > 0.5, k = new Shop(121), W = 98, D = 64, H = 21, tin = paint(0x3f6a63), lid = paint(0x45766d), metal = { ...S.tin, m: M.brass }, plan = oblong(W, D, 13, 5), ring = (p: V2[], y: number): V3[] => p.map(([x, z]) => [x, y, -z]), wall = inset(plan, 0.8);
  k.paint(tin).loft([ring(inset(plan, 1.2), 0), ring(plan, 1.2), ring(plan, H - 2.4)]); k.paint(metal).loft([ring(plan, H - 2.4), ring(plan, H - 0.6), ring(wall, H), ring(wall, 1.4)]); k.push().move(0, 1.4, 0).pitch(-Math.PI / 2).paint({ ...metal, c: 0x8f918a }).fill(wall, 0).pop();
  if (open) {
    const one = (x: number, y: number, z: number, a: number, b: number, face: number) => { k.push().move(x, y, z).turn(face).pitch(-Math.PI / 2 + a).turn(b); k.paint({ ...S.brass, c: blend(0xb98a3e, 0xdcb25f, k.rand()) }).plate(circle(13.6, 18), 2.2, { bevel: 0.5 }); k.paint({ ...S.brass, c: 0x86622c }).fill([[-8.4, -1], [-6.6, -4.4], [6.4, -4.4], [8.8, -0.2]], 1.25).fill([[-5, -0.2], [3.6, -0.2], [3.2, 2.4], [-4.6, 2.4]], 1.25).fill([[-0.4, 3], [2.8, 3], [2.5, 5.6], [0, 5.6]], 1.25).ink(circle(11.4, 16), 0.6, { closed: true, z: 1.25 }).pop(); };
    for (let i = 0; i < count; i++) { const g = Math.floor(i / 6), r = i % 6; one(-31 + r * 12.2 + k.rand() * 5, 3 + g * 2.7 + r * 0.3, (i % 2 ? 9 : -10) + (k.rand() - 0.5) * 8, (k.rand() - 0.5) * 0.24, (k.rand() - 0.5) * 0.2, k.rand() * 6); }
    // One button. It was all he had.
    k.push().move(27, 3.4 + Math.min(3, count / 6) * 2, -16).pitch(-Math.PI / 2 + 0.12).paint(paint(0x3c4a63)).plate(circle(9, 16), 2.2, { bevel: 0.7, holes: [[-2.2, -2.2], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2]].map(([x, y]) => circle(1, 6, x, y)) }).pop();
  }
  k.push(); if (open) k.move(0, H - 1, -D / 2 - 0.5).pitch(-1.92).move(0, 0, D / 2 + 0.5); else k.move(0, H - 5.4, 0);
  const lp = oblong(W + 1.6, D + 1.6, 13.6, 5); k.paint(lid).loft([ring(lp, 0), ring(lp, 4.6), ring(inset(lp, 1.4), 6)]); k.push().move(0, 6, 0).pitch(-Math.PI / 2); k.paint(lid).fill(inset(lp, 1.4), 0); k.paint(paint(0xd9c48c)).ink(oblong(W - 12, D - 12, 9, 4), 1.1, { closed: true, z: 0.12 }).text('CLOVE', 14, 0, 1, { weight: 2.4, z: 0.12 }).text('AND MENT', 6.4, 0, -13.4, { weight: 1, z: 0.12 }); for (const s of [-1, 1]) k.ink([[s * 32, -10], [s * 24, -10]], 1, { z: 0.12 }); k.paint(metal).fill(curve([[30, 16], [40, 22], [43, 12], [36, 6], [31, 9]], 3, true), 0.2).fill(curve([[-44, -20], [-36, -23], [-34, -17], [-42, -13]], 3, true), 0.2).fill(curve([[8, 24], [17, 25], [14, 21]], 2, true), 0.2); k.pop();
  k.push().move(0, 0.4, 0).pitch(Math.PI / 2).paint(metal).fill(inset(lp, 0.8), -5).pop(); k.paint(metal).loft([ring(inset(lp, 0.8), 5), ring(inset(lp, 0.8), 0), ring(lp, 0)]); k.pop();
  for (const x of [-26, 26]) k.paint(metal).turned([x - 7, H - 1.4, -D / 2 - 1], [x + 7, H - 1.4, -D / 2 - 1], [[0, 1.5], [14, 1.5]], 8, { caps: true }); return k.finish({ shade: 0.9, stand: true });
}

/** Ruth's. The jaws are nickel and the handles were, until she taped them. It hangs from the mirror on a bootlace. */
export function punch(o?: Options): Mesh {
  const k = new Shop(122), open = clamp(num(o, 'open', 1)), a = 0.115 * open, st = S.nickel; k.push().move(0, 0, 0);
  // Pivot is at x=74. Each half is a handle, a boss and a jaw.
  const half = (s: number) => {
    k.push().move(74, 0, 0).roll(s * a).move(-74, 0, 0).size(1, s, 1);
    const top: V2[] = curve([[-34, 23.5], [-10, 25.5], [24, 22], [50, 13], [66, 9.6], [82, 9.4], [96, 11.6], [118, 11.2], [124, 7.4]], 4), bot: V2[] = curve([[124, 3.2], [108, 2.4], [92, -1.8], [78, -8.4], [68, -7.4], [58, 0.6], [44, 6.4], [20, 13.4], [-10, 17], [-33, 16]], 4);
    k.paint({ ...st, c: s > 0 ? 0xb7b6ac : 0xa9a89f }).plate([...top, ...bot], 4.2, { z: s > 0 ? -0.2 : -4, bevel: 0.9 });
    // Tape, wound on one evening and never straightened.
    for (let i = 0; i < 7; i++) { const x0 = -36 + i * 11.2, x1 = x0 + 13, mid = (x: number) => mix(20.6, 14.6, ease(-10, 44, x)) - (x > 24 ? (x - 24) * 0.22 : 0), r = (x: number, g: number): V3[] => Array.from({ length: 10 }, (_, j): V3 => { const t = j / 10 * TAU; return [x + Math.sin(t) * 1.6, mid(x) + Math.sin(t) * 6.6 * g, (s > 0 ? 1.9 : -1.9) - Math.cos(t) * 4.4 * g]; }); k.paint({ ...BLUE, c: [0x3c6f8f, 0x37678a, 0x427698][i % 3] }).loft([r(x0, 0.94), r(x0 + 1, 1), r(x1, 0.96)], { caps: i ? false : 'first' }); }
    k.pop();
  }; half(1); half(-1);
  k.paint(S.dull).push().move(74, 0, 4).screw(5.6, 'slot', 0.7, 12).pop().push().move(74, 0, -4).turn(Math.PI).screw(5.6, 'rivet', 0, 12).pop();
  // Die, post, and the little cup that catches the dots. It's full of dots.
  k.push().move(74, 0, 0).roll(-a).move(40, 0, 0); k.paint(st).turned([0, -11, 0], [0, 4, 0], [[0, 8.4], [2, 9.2], [12.4, 9.2], [13.4, 8.4]], 16, { caps: true }); k.paint(S.dark).push().move(0, 2.45, 0).pitch(-Math.PI / 2).fill(circle(4.4, 12), 0).pop(); for (let i = 0; i < 9; i++) { k.paint(i % 3 ? S.buff : S.print); k.push().move((k.rand() - 0.5) * 12, -12.6 - k.rand(), (k.rand() - 0.5) * 11).pitch(1.4 + k.rand() * 0.4).fill(circle(4, 7), 0, [], { both: true }).pop(); } k.pop();
  k.push().move(74, 0, 0).roll(a).move(40, 0, 0); k.paint(st).turned([0, 16, 0], [0, 2.4, 0], [[0, 5], [1.4, 6], [6, 6], [6.4, 4.1], [13.6, 4]], 14, { caps: true }); k.pop();
  k.paint(S.steel); k.wire(curve3([[52, -9, 0], [58, -3, 0], [62, 0, 0], [58, 3.4, 0], [52, 9, 0]], 3), 1, 5);
  k.paint(paint(0x3a2f28)); k.wire(curve3([[-34, 20, 2], [-43, 24, 3], [-52, 16, 5], [-58, -4, 3], [-52, -19, -2], [-42, -23, -4], [-35, -20, -2]], 3), 1.3, 5); k.push().move(-57, -2, 3.4).paint(paint(0x3a2f28)).ball(3, 2.6, 2.6, 0, 0, 0, 7, 5); k.wire([[0, 0, 0], [-7, -7, 1.6], [-9, -15, 0.6]], 1.2, 5).wire([[0, 0, 0], [-9, -1, -2.4], [-16, -6, -3.4]], 1.2, 5).pop();
  k.anchor('tip', 114, 0, 0).anchor('jaw', 114, 2.6, 0).anchor('grip2', 40, 0, 0).pop(); return k.finish({ shade: 0.8, crease: 38, cell: 2 });
}

/** Opens Bay Four. Somebody has filed a square hole in the bow, five millimetres across, and it isn't for a hook. */
export function bayKey(o?: Options): Mesh {
  const k = new Shop(123), b: Paint = { ...S.oldBrass, c: 0xa88443 }, hi = { ...S.brass, c: 0xd2aa5a }; k.push();
  // Bow at the origin, blade along +X.
  const bow = curve([[-13.5, 0], [-11, 8.6], [-2, 13.6], [7, 11.4], [12.4, 5.2], [16, 4], [16, -4], [12.4, -5.2], [7, -11.4], [-2, -13.6], [-11, -8.6]], 3, true), sq: V2[] = [[-9.6, -2.5], [-4.6, -2.5], [-4.6, 2.5], [-9.6, 2.5]];
  k.paint(b).plate(bow, 3.6, { bevel: 0.8, holes: [sq], edge: hi }); k.paint(hi).ink(sq, 0.9, { closed: true, z: 1.84 }); k.push().turn(Math.PI).ink(sq.map(([x, y]): V2 => [-x, y]), 0.9, { closed: true, z: 1.84 }).pop(); k.paint({ ...b, c: 0x5b4420 }).text('4', 11, 4.2, -5.4, { weight: 1.7, z: 1.86 });
  k.push().turn(Math.PI).paint({ ...b, c: 0x5b4420 }).words(-10, 3, 16, 1.6, { z: 1.86 }).words(-9, -1.6, 13, 1.6, { z: 1.86 }).pop();
  k.paint(b).turned([14, 0, 0], [62, 0, 0], [[0, 4.8], [2, 5.4], [4, 4.4], [6, 3.5], [44, 3.4], [46.4, 2.7], [48, 1]], 12, { caps: 'last' }); k.paint(b).plate([[45, -1.5], [59, -1.5], [59, -12.6], [56.4, -12.6], [56.4, -8.4], [53.6, -8.4], [53.6, -13.4], [50, -13.4], [50, -6.8], [47.4, -6.8], [47.4, -11.8], [45, -11.8]], 2.8, { bevel: 0.35, edge: hi });
  // Tape round the bow, with whose it is, once she's decided.
  const whose = tagged(o); if (whose !== undefined) { const T: Paint = { ...S.page, c: 0xdcc58e }, x0 = -2.4, x1 = 11.4, edge = bow.filter(([x]) => x > x0 && x < x1), up = edge.filter(p => p[1] > 0).sort((a, b) => a[0] - b[0]), high = (x: number) => { const q = up.findIndex(p => p[0] >= x), a = up[Math.max(0, q - 1)], b = up[q < 0 ? up.length - 1 : q]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0] || 1))) + 0.35; }, xs = Array.from({ length: 8 }, (_, q) => mix(x0, x1, q / 7)); k.paint(T).plate([...xs.map((x): V2 => [x, -high(x)]), ...[...xs].reverse().map((x): V2 => [x, high(x)])], 4.2, { bevel: 0.3 }); if (whose) { const t = Math.min(7.4, 21.5 / (whose.length * 0.86)); for (const s of [0, 1]) k.push().turn(s * Math.PI).move(s ? -4.2 : 4.2, 0, 0).roll(Math.PI / 2).paint(S.ink).text(whose, t, 0, -t / 2, { weight: t * 0.15, hand: 0.06, track: 0.3, z: 2.22 }).pop(); } }
  // Bell wire, twisted on by an electrician, and a washer so it doesn't get lost in a pocket.
  const loop = curve3([[-4.8, 1.4, -0.6], [-7, 1.6, 3], [-13, 5, 2.4], [-22, 10.4, 0.8], [-34, 11, 0.2], [-44, 4, -0.2], [-45, -5, -0.4], [-36, -12, -0.6], [-24, -11, -0.6], [-14, -5, -1.6], [-7, 0, -3], [-4.8, 1, -0.6]], 3), white = paint(0xe2dccb), stripe = paint(0x3f6a63);
  for (let i = 0; i + 1 < loop.length; i++) k.paint(i % 2 ? stripe : white).wire([loop[i], loop[i + 1]], 1.15, 6); k.paint(white).wire(curve3([[-45.6, 0, 0], [-51, 1, 0.6], [-55, 5, 1]], 2), 1.15, 5).paint(S.copper).wire([[-55, 5, 1], [-57.6, 8, 1.4]], 0.6, 4); k.paint(stripe).wire(curve3([[-45.6, -1, 0], [-51, -3, 0.4], [-54, -8, 0]], 2), 1.15, 5).paint(S.copper).wire([[-54, -8, 0], [-56, -11, -1]], 0.6, 4);
  k.push().move(-41, -13, -0.4).roll(0.5).turn(0.1).pitch(0.06).paint({ ...S.steel, c: 0x9aa3a5 }).plate(circle(8.4, 18), 1.7, { bevel: 0.35, holes: [circle(3.6, 12, 0, 3)] }).pop(); k.anchor('bow', -7.1, 0, 0).anchor('tip', 62, 0, 0).anchor('loop', -45, 0, 0).pop(); return k.finish({ shade: 0.7, cell: 1.2, crease: 40, wear: [{ at: [4, 10, 1.8], r: 9, c: 0xe0bd72, k: 0.7, only: M.brass }, { at: [4, -10, 1.8], r: 9, c: 0xe0bd72, k: 0.7, only: M.brass }] });
}

/** An adjustable, older than anyone who uses it. The jaw has been dressed square again on a wheel. */
export function wrench(): Mesh {
  const k = new Shop(124), st: Paint = { ...S.steel, c: 0x7f8789 }, hi = { ...S.steel, c: 0xb9bfbf }, dark = { ...S.dull, c: 0x5a5f62 };
  k.push(); const body: V2[] = [...curve([[-92, 9], [-60, 8], [0, 7.4], [64, 8.4], [84, 14], [98, 25], [116, 29.6]], 4), [128, 25.4], [127, 12.8], [103, 10.4], [101.4, -6], [96, -13.4], [84, -13.2], [74, -9.6], ...curve([[64, -8.4], [0, -7.4], [-60, -8], [-92, -9], [-100, -5.6], [-102, 0], [-100, 5.6]], 4)];
  k.paint(st).plate(body, 10.5, { bevel: 2, edge: hi, holes: [oval(4.4, 4.4, 12, -93, 0)] }); k.paint(dark).fill(oblong(118, 6.6, 3.2, 3, -10, 0), 5.35).push().turn(Math.PI).fill(oblong(118, 6.6, 3.2, 3, 10, 0), 5.35).pop();
  k.paint(hi).plate([[104.6, -8], [104.6, 1.4], [128, 3.8], [130, -1.4], [124, -10], [112, -13], [106, -20], [98, -20], [96.6, -14]], 8.4, { bevel: 1 }); k.paint(S.dark).fill(oblong(15, 10, 1, 1, 90, -10.4), 5.3).push().turn(Math.PI).fill(oblong(15, 10, 1, 1, -90, -10.4), 5.3).pop(); k.paint({ ...S.nickel, c: 0xa7a89f }).turned([83.4, -11, 0], [97, -11, 0], [[0, 5.6], [1, 6.4], [12.4, 6.4], [13.4, 5.6]], 14, { caps: true }); k.paint(dark); for (let i = 0; i < 5; i++) k.turned([85.4 + i * 2.6, -11, 0], [86.2 + i * 2.6, -11, 0], [[0, 6.6], [0.8, 6.6]], 14);
  // Three rings of paint: his, then hers, then the apprentice's.
  for (const [x, c] of [[-74, 0x3f6a63], [-67, 0xc79a4a], [-60, 0x8f9ea6]] as const) k.paint(paint(c)).loft([x, x + 4.6].map(q => { const y = 8.5 + (q < -62 ? 0.25 : 0); return [[-y - 0.2, 3.4], [-y + 1.6, 5.4], [y - 1.6, 5.4], [y + 0.2, 3.4], [y + 0.2, -3.4], [y - 1.6, -5.4], [-y + 1.6, -5.4], [-y - 0.2, -3.4]].map(([u, v]): V3 => [q, u, v]).reverse(); })); k.anchor('tip', 116, 6, 0).anchor('grip2', -60, 0, 0).pop(); return k.finish({ shade: 0.7, crease: 40 });
}
/** The handle split, so it was drilled and pinned with a nail and bound with fishing line. */
export function screwdriver(): Mesh {
  const k = new Shop(125), wood = { ...S.handled, c: 0x8a5c34 }, st = { ...S.steel, c: 0x8d9597 }; k.paint(wood).turned([-46, 0, 0], [44, 0, 0], [[0, 8], [1.4, 11], [6, 13.4], [20, 14.6], [44, 13.6], [62, 11.4], [74, 9], [82, 8.4], [90, 8]], 16, { caps: 'first', shape: (s, r, t) => [s, r * (s > 8 && s < 60 ? 1 - 0.09 * (0.5 + 0.5 * Math.cos(t * 6)) : 1)], tint: p => p[0] < -44 ? 0x5a3a20 : undefined }); k.paint(S.brass).turned([43, 0, 0], [54, 0, 0], [[0, 8.6], [1, 9], [8, 8.4], [11, 5]], 14, { caps: 'last' });
  k.paint(st).turned([52, 0, 0], [152, 0, 0], [[0, 3.8], [74, 3.6], [82, 3.5]], 10); const tip = (x: number, w: number, t: number): V3[] => Array.from({ length: 10 }, (_, i): V3 => { const a = i / 10 * TAU; return [x, clamp(Math.sin(a) * 1.5, -1, 1) * w, -clamp(Math.cos(a) * 1.5, -1, 1) * t]; }); k.loft([tip(132, 3.5, 3.4), tip(142, 5.2, 2.2), tip(149, 5, 1), tip(152, 4.7, 0.65)], { caps: 'last' });
  k.paint(paint(0xb9c2b0)).coil([[18, 0, 0], [31, 0, 0]], 11.4, 0.55, 9, 4, 12); k.paint(S.dark).ink([[-40, 0.4], [-20, 1], [4, -0.4], [16, 0.4]], 0.7, { z: 14.4, soft: 0.5, lift: p => [p[0], p[1], 13.9 - Math.abs(p[0] + 18) * 0.045] }); k.paint(S.dull).push().move(-26, 0, 0).push().move(0, 14.2, 0).pitch(-Math.PI / 2).screw(2.2, 'rivet').pop().push().move(0, -14.2, 0).pitch(Math.PI / 2).screw(2.2, 'rivet').pop().pop(); k.anchor('tip', 152, 0, 0); return k.finish({ shade: 0.6, crease: 44 });
}
/** Turned out of a fence post. One face is much more tired than the other. */
export function mallet(): Mesh {
  const k = new Shop(126), head = { ...S.beech, c: 0xb58a58 }, grain = { ...S.beech, c: 0xc9a472 }; k.push(); k.paint({ ...S.ash, c: 0xb99564 }).turned([-110, 0, 0], [186, 0, 0], [[0, 9], [2, 12.4], [8, 13.8], [30, 13], [120, 11.6], [200, 12.4], [236, 13], [294, 11.8], [296, 10]], 12, { caps: true, shape: (s, r, t) => [s, r * (1 + 0.12 * Math.cos(t * 2 + Math.PI))], tint: p => blend(0xb99564, 0x7e5c39, ease(-30, -80, p[0]) * 0.75) });
  k.push().move(160, 0, 0); const r = 37, prof: [number, number][] = [[-66, r - 7], [-64, r - 3], [-56, r], [-20, r + 0.6], [20, r + 0.6], [50, r], [59, r - 1], [62.4, r - 5]]; k.paint(head).turned([0, -66, 0], [0, 64, 0], prof.map(([s, q]): V2 => [s + 66, q]), 22, { shape: (s, q, t) => { const w = s > 118 ? 1 + 0.06 * Math.sin(t * 3) + 0.05 * Math.sin(t * 7) : 1; return [s + (s > 118 ? 2.6 * Math.sin(t * 4 + 1) : 0), q * w]; } });
  for (const s of [-1, 1]) { k.push().move(0, s < 0 ? -66 : 62.4, 0).pitch(-s * Math.PI / 2); const q = r - (s < 0 ? 7 : 5); k.paint(grain).fill(circle(q, 22), 0, [], { tint: p => blend(0xc9a472, s > 0 ? 0x8f6a42 : 0xb48a58, ease(q * 0.2, q, Math.hypot(p[0], p[1]))) }); k.paint({ ...S.beech, c: 0x9a7348 }); for (const e of [0.3, 0.52, 0.74, 0.9]) k.ink(circle(q * e, 18, 1.5, -1), 0.6, { closed: true, z: 0.15 }); k.paint(S.dark).ink([[2, -1], [10, 8], [17, 21]], 0.9, { z: 0.2, soft: 0.5 }); if (s > 0) k.ink([[1, -2], [-12, -9], [-22, -8]], 1, { z: 0.2, soft: 0.5 }).ink([[2, -3], [5, -18]], 0.8, { z: 0.2, soft: 0.5 }); k.pop(); }
  k.paint(S.dark).turned([25.6, 0, 0], [25.6, 0.1, 0], [[0, 0.1], [0.1, 0.1]], 4); for (const y of [-48, 45]) k.paint({ ...S.copper, c: 0x9c5f3e }).turned([0, y - 3, 0], [0, y + 3, 0], [[0, r + 0.3], [0.6, r + 1.2], [5.4, r + 1.2], [6, r + 0.3]], 22); k.paint(S.walnut).push().move(37.4, 0, 0).turn(Math.PI / 2).plate(oblong(4, 16, 0.5, 1), 2, { z: -1 }).pop().pop(); k.anchor('tip', 160, 64, 0).pop(); return k.finish({ shade: 0.7 });
}
export { arc, gear, shift };
