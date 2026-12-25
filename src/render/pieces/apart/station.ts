// Where the bus goes. One platform, one shed, a line of poplars, and a board
// across the rails that can only be read once the train has gone.
import { M, type Kit, type Mesh, type Paint, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';
import { HALF, bar, bench, bulb, card, dip, gabled, hash, lerp, lit, mix, pipe, post, rod, tint } from '../rise/bits.ts';
import { cardSign } from '../rise/facade.ts';
import { planks } from '../rise/rooms.ts';
import { locomotive } from '../rise/train.ts';
import { weldAll } from './later.ts';

type Opt = Record<string, string | number | boolean>;
/** Top of the platform is nought. The rails are three feet below, and the train goes off to the right. */
const G = -0.95, TRACK = -1.78, HULL = 1.42, FLOOR = 0.16, SILL = 1.0, HEAD = 1.98, EAVE = 2.5;
const LIVERY = tint(P.river, 0x1f4243, { m: M.paint, vary: 0.03 }), CREAMY = tint(P.cream, 0xd9cba8, { m: M.paint, vary: 0.03 }), IRON = tint(P.iron, 0x2c2a29, { vary: 0.06 }), IN: Paint = { c: 0x9a6a3e, m: M.wood, vary: 0.07 }, PLUSH: Paint = { c: 0x7a3a34, m: M.cloth, vary: 0.05 };

/** Fields, a road, a hill or two. High enough all round that nobody would think of a river. */
function country(k: Kit) {
  const high = (x: number, z: number) => { const r = Math.hypot(x - 20, z), far = Math.max(0, Math.min(1, (r - 90) / 330)), roll = Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.013 - 0.4); return G - 0.05 + far * far * (26 + 15 * roll) + Math.max(0, r - 60) * 0.008 * roll; };
  const rs = [0, 14, 30, 52, 84, 130, 190, 270, 360, 470], n = 40, crops = [0x7d7443, 0x8f7c4a, 0x5f6b3d, 0x6e6a40, 0xa08a55, 0x55613a, 0x786049], p = (i: number, j: number): V3 => { const a = j / n * Math.PI * 2, x = 20 + Math.cos(a) * rs[i] * 1.12, z = Math.sin(a) * rs[i]; return [x, i < 2 ? G - 0.05 : high(x, z), z]; };
  for (let i = 0; i + 1 < rs.length; i++) for (let j = 0; j < n; j++) { const field = hash(Math.floor(j / (i > 5 ? 3 : 2)), i > 6 ? 7 : i, 4); k.paint({ c: i < 2 ? 0x6b6a45 : mix(crops[Math.floor(field * crops.length)], 0x5d6b5c, i / 13), m: M.ground, vary: 0.05 }); if (i === 0) k.tri(p(0, 0), p(1, j + 1), p(1, j)); else k.quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1)); }
  // Hedges between them, darker the nearer they are, and a barn with one thing in it to look at.
  for (let i = 0; i < 90; i++) { const a = hash(i, 1) * Math.PI * 2, r = 46 + hash(i, 2) * 230, x = 20 + Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z + 1.8) < 12) continue; const s = 1.6 + hash(i, 3) * 2.6; k.paint({ c: mix(0x3d4a2e, 0x5f6d5e, Math.min(1, r / 260)), m: M.leaf, vary: 0.12, wind: 0.05 }).ball(s * 1.5, s * 0.8, s, x, high(x, z) + s * 0.45, z, 7, 4); }
  k.at(46, high(46, -74), -74, 0.5, k => { k.paint({ c: 0x6a4438, m: M.wood, vary: 0.08 }).box(13, 4.6, 8, 0, 0, 0); gabled(k, tint(P.ironRed, 0x6f4a40), -6.8, 6.8, -4.3, 4.3, 4.6, 7.6, 'x'); k.paint(lit(P.lamp, 0.8)); card(k, 1.2, 0.2, 2.4, 2.4, 4.03); });
  // Poplars: somebody planted eleven and one has gone.
  for (let i = 0; i < 11; i++) { if (i === 7) continue; const x = -52 + i * 9.4 + hash(i, 4), z = -27 - hash(i, 5) * 1.6, h = 11 + hash(i, 6) * 4.4; k.paint({ c: 0x4a4034, m: M.wood }).lathe([[0.24, 0], [0.13, h * 0.5]], 6, x, G, z, { caps: false }); const gold = mix(0x9a8a35, 0x55642f, hash(i, 7)); k.paint({ c: mix(gold, 0x2c3420, 0.45), m: M.leaf, vary: 0.2, wind: 0.2 }); const at = (u: number) => 0.24 + 1.0 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.92)), 0.8) * (1 - u * 0.45); k.lathe(Array.from({ length: 12 }, (_, j): [number, number] => [j === 11 ? 0.02 : at(j / 11) * (0.86 + 0.2 * hash(i, j, 8)), h * (0.1 + 0.9 * j / 11)]), 9, x, G, z, { caps: false });
    // Every leaf on it points up, so what you see from here is a lot of small upright strokes.
    for (let j = 0; j < 90; j++) { const u = hash(i, j, 1) * 0.94, a = hash(i, j, 2) * Math.PI * 2, r = at(u) * (0.93 + 0.2 * hash(i, j, 3)), y = G + h * (0.1 + 0.9 * u), l = 0.7 + 0.7 * hash(i, j, 5), w = 0.16 + 0.12 * hash(i, j, 6), c = Math.cos(a), s = Math.sin(a), X = x + c * r, Z = z + s * r; k.paint({ c: mix(gold, hash(i, j, 9) < 0.4 ? 0xc7a848 : 0x3c4a28, 0.35), m: M.leaf, vary: 0.12, wind: 0.5 }); k.sheet([X - s * w, y, Z + c * w], [X + s * w, y, Z - c * w], [X + s * w * 0.25 - c * 0.12, y + l, Z - c * w * 0.25 - s * 0.12], [X - s * w * 0.25 - c * 0.12, y + l, Z + c * w * 0.25 - s * 0.12]); }
  }
}
/** Two rails and as many sleepers as anybody will count. */
function line(k: Kit) {
  k.paint({ c: 0x6f675d, m: M.ground, vary: 0.12 }); for (let i = 0; i < 30; i++) { const a = -90 + i * 12, b = a + 12; k.quad([a, G, TRACK + 1.72], [b, G, TRACK + 1.72], [b, G + 0.16, TRACK + 1.2], [a, G + 0.16, TRACK + 1.2]).quad([a, G + 0.16, TRACK + 1.2], [b, G + 0.16, TRACK + 1.2], [b, G + 0.16, TRACK - 1.2], [a, G + 0.16, TRACK - 1.2]).quad([a, G + 0.16, TRACK - 1.2], [b, G + 0.16, TRACK - 1.2], [b, G, TRACK - 1.9], [a, G, TRACK - 1.9]); }
  k.paint({ c: 0x57493c, m: M.wood, vary: 0.13 }); for (let i = 0; i < 112; i++) { const x = -26 + i * 0.68; k.box(0.24, 0.07, 2.5, x, G + 0.15, TRACK + (hash(i, 2) - 0.5) * 0.06); } k.paint({ c: 0x8f8d86, m: M.metal, vary: 0.02 }); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) k.box(30.02, 0.14, 0.07, -75 + i * 30, G + 0.22, TRACK + s * 0.76);
  // Wires, on the far side, keeping the line company.
  for (let i = 0; i < 9; i++) { const x = -44 + i * 31; k.paint(tint(P.timber, 0x4f4338)); rod(k, [x, G, -7.4], [x + 0.1, 6.2, -7.4], 0.11, 6); for (const y of [5.3, 5.9]) k.beam([x, y, -8.3], [x, y, -6.5], 0.09, 0.11); if (i < 8) { k.paint(IRON); for (const [y, z] of [[5.42, -8.2], [5.42, -6.6], [6.02, -8.2], [6.02, -6.6]] as const) k.sag([x, y, z], [x + 31, y, z], 0.75, 0.011, 9, 3); } }
}
const windows = (x0: number, n: number, step = 1.25) => Array.from({ length: n }, (_, i) => x0 + i * step);
/**
 * A coach with its lamps on. The near one is hollow, because three people may
 * or may not be sitting in it. Its first door is open for as long as it stands.
 */
function coach(k: Kit, x0: number, x1: number, hollow: boolean) {
  const door = hollow ? [-3.35, -2.45] as const : null, w = 0.94, all = hollow ? [...windows(-8.1, 4), ...windows(-1.15, 10)] : windows(x0 + 1.4, Math.floor((x1 - x0 - 2.2) / 1.25)), L = x1 - x0, cx = (x0 + x1) / 2;
  k.paint(IRON); bar(k, x0 + 0.1, x1 - 0.1, G + 0.55, FLOOR - 0.02, TRACK - 1.18, TRACK + 1.18, ''); for (const t of [x0 + 3, x1 - 3]) for (const u of [-1.05, 1.05]) for (const s of [-1, 1]) k.push().move(t + u, G + 0.36 + 0.43, TRACK + s * 0.76).pitch(HALF).lathe([[0.43, -0.06], [0.43, 0.06], [0.1, 0.08]], 16, 0, 0, 0).pop();
  for (const s of [-1, 1]) k.at(0, 0, TRACK, s > 0 ? 0 : Math.PI, k => {
    const X = (x: number) => s > 0 ? x : -x, sheet = (a: number, b: number, y0: number, y1: number, z = HULL) => card(k, Math.min(X(a), X(b)), y0, Math.max(X(a), X(b)), y1, z), open = s > 0 && door;
    k.paint(LIVERY); if (open) { sheet(x0, open[0], G + 0.62, SILL); sheet(open[1], x1, G + 0.62, SILL); } else sheet(x0, x1, G + 0.62, SILL); k.paint(CREAMY); if (open) { sheet(x0, open[0], HEAD, EAVE); sheet(open[1], x1, HEAD, EAVE); sheet(open[0], open[1], 2.12, EAVE); } else sheet(x0, x1, HEAD, EAVE);
    const at = [...all].sort((a, b) => a - b); let from = x0; for (const c of [...at, NaN]) { const to = Number.isNaN(c) ? x1 : c - w / 2; if (open && from < open[0] && to > open[1]) { sheet(from, open[0], SILL, HEAD); sheet(open[1], to, SILL, HEAD); } else sheet(from, to, SILL, HEAD); from = c + w / 2; }
    k.paint(tint(P.brass, 0xb98f46)); bar(k, Math.min(X(x0), X(x1)), Math.max(X(x0), X(x1)), SILL - 0.05, SILL - 0.01, HULL, HULL + 0.016, 'b');
    if (!hollow) { k.paint({ c: 0xe0a45c, m: M.glass, glow: 0.62, vary: 0.05 }); for (const c of all) sheet(c - w / 2, c + w / 2, SILL, HEAD, HULL - 0.03); }
    // The frame of each, thick enough to rest an elbow in.
    k.paint(IN); for (const c of all) { const a = Math.min(X(c - w / 2), X(c + w / 2)), b = a + w, q = HULL, r = HULL - 0.09; k.quad([a, SILL, r], [b, SILL, r], [b, SILL, q], [a, SILL, q]).quad([a, HEAD, q], [b, HEAD, q], [b, HEAD, r], [a, HEAD, r]).quad([a, SILL, r], [a, SILL, q], [a, HEAD, q], [a, HEAD, r]).quad([b, SILL, q], [b, SILL, r], [b, HEAD, r], [b, HEAD, q]); }
    k.paint(P.cream).letters('N. S. R.', 0.26, X(hollow ? 0.1 : cx), 0.34, HULL + 0.006, { weight: 0.04, track: 0.3 }); if (hollow) k.letters('PLENTY OF ROOM', 0.085, X(0.1), 0.14, HULL + 0.006, { weight: 0.013, track: 0.3 });
  });
  for (const [x, f] of [[x0, -1], [x1, 1]] as const) k.at(x, 0, TRACK, f * HALF, k => { k.paint(LIVERY); card(k, -HULL, G + 0.62, HULL, SILL); k.paint(CREAMY); card(k, -HULL, SILL, HULL, EAVE); k.paint(IRON); bar(k, -0.55, 0.55, 0.1, 2.15, 0, 0.32, 'b'); });
  k.paint({ c: 0x6c6a64, m: M.metal, vary: 0.05 }).skin([x0 - 0.1, x1 + 0.1].map((x): V3[] => [[x, EAVE - 0.03, TRACK + HULL + 0.07], [x, EAVE + 0.1, TRACK + HULL + 0.05], [x, EAVE + 0.36, TRACK + 0.85], [x, EAVE + 0.47, TRACK], [x, EAVE + 0.36, TRACK - 0.85], [x, EAVE + 0.1, TRACK - HULL - 0.05], [x, EAVE - 0.03, TRACK - HULL - 0.07]]), { caps: true }); for (let i = 0; i < 5; i++) k.paint(IRON).lathe([[0.11, 0], [0.13, 0.06], [0.05, 0.14]], 8, x0 + L * (i + 0.5) / 5, EAVE + 0.45, TRACK);
  if (!hollow) return;
  // Inside. Seats back to back, a rack for whatever you brought, and the light everybody looks tired in.
  k.openSky(0.3); planks(k, x0 + 0.04, TRACK - HULL + 0.04, x1 - 0.04, TRACK + HULL - 0.04, FLOOR, 'x', { c: 0x7b5f45, m: M.wood, vary: 0.1 }, { w: 0.14 }); k.paint(tint(P.cream, 0xd8cca8, { glow: 0.05 })).quad([x0, EAVE - 0.02, TRACK - HULL], [x1, EAVE - 0.02, TRACK - HULL], [x1, EAVE - 0.02, TRACK + HULL], [x0, EAVE - 0.02, TRACK + HULL]);
  for (const s of [-1, 1]) { const z = TRACK + s * (HULL - 0.012), near = s > 0, flat = (a: number, b: number, y0: number, y1: number) => near ? k.quad([b, y0, z], [a, y0, z], [a, y1, z], [b, y1, z]) : k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]); k.paint(IN); const gap = near ? door! : null; if (gap) { flat(x0, gap[0], FLOOR, SILL); flat(gap[1], x1, FLOOR, SILL); } else flat(x0, x1, FLOOR, SILL); k.paint(tint(P.cream, 0xc9b88e, { glow: 0.03 })); flat(x0, x1, HEAD, EAVE); let from = x0; for (const c of [...all].sort((a, b) => a - b).concat(NaN)) { const to = Number.isNaN(c) ? x1 : c - w / 2; if (gap && from < gap[0] && to > gap[1]) { flat(from, gap[0], SILL, HEAD); flat(gap[1], to, SILL, HEAD); } else flat(from, to, SILL, HEAD); from = c + w / 2; }
    k.paint(P.brass); for (const h of [2.06, 2.14]) rod(k, [x0 + 0.2, h, z - s * 0.24], [x1 - 0.2, h, z - s * 0.24], 0.01, 4); }
  for (const x of [-7.48, -5.0, -1.78, 0.72, 3.22, 5.72, 8.22]) for (const s of [-1, 1]) { const z = TRACK + s * 0.84; k.paint(PLUSH); k.soft(0.14, 0.72, 1.0, x, FLOOR + 0.42, z, 0.05); for (const f of [-1, 1]) k.soft(0.44, 0.13, 1.0, x + f * 0.3, FLOOR + 0.32, z, 0.04); k.paint(IN); k.box(0.86, 0.32, 0.94, x, FLOOR, z); k.paint(P.brass).ball(0.035, 0.035, 0.035, x, FLOOR + 1.17, z - s * 0.44, 7, 5); }
  for (const x of [-6.2, -2.9, 0.1, 3.4, 6.7]) { k.paint(P.brass).lathe([[0.1, 0], [0.03, 0.05]], 8, x, EAVE - 0.08, TRACK, { caps: false }); bulb(k, x, EAVE - 0.13, TRACK, 0.055, lit(P.lamp, 1)); k.light(x, EAVE - 0.35, TRACK, { c: 0xffd39a, r: 6.5, p: 1.05, name: 'station.coach' }); }
  k.openSky(1); k.at(door![0], 0, TRACK + HULL, -1.9, k => { k.paint(LIVERY); bar(k, -0.88, 0, FLOOR, SILL, -0.02, 0.03, ''); k.paint(CREAMY); bar(k, -0.88, 0, HEAD, 2.12, -0.02, 0.03, ''); bar(k, -0.1, 0, SILL, HEAD, -0.02, 0.03, ''); bar(k, -0.88, -0.78, SILL, HEAD, -0.02, 0.03, ''); k.paint(P.brass); rod(k, [-0.8, 0.86, 0.05], [-0.64, 0.86, 0.05], 0.012, 5); }); k.paint(IRON).box(0.9, 0.05, 0.26, -2.9, FLOOR - 0.2, TRACK + HULL + 0.12);
}
/** What there is to stand on. */
function platform(k: Kit) {
  k.paint(tint(P.concrete, 0x86807a)); bar(k, -24, 26, G, -0.05, -0.02, 0.24, 'b'); k.paint(tint(P.pier, 0x776855)); planks(k, -24, 0.42, 26, 5.6, 0, 'z', tint(P.deck, 0x8d7960, { vary: 0.11 }), { w: 0.17, run: 2.6 }); k.paint({ c: 0xcfc6ad, m: M.paint, vary: 0.06 }).box(50, 0.055, 0.44, 1, -0.05, 0.2); k.paint(tint(P.dirt, 0x7a6f5b)).quad([-24, -0.03, 9.6], [26, -0.03, 9.6], [26, -0.03, 5.58], [-24, -0.03, 5.58]);
  for (const x of [-24, 26]) { const e = x < 0 ? -1 : 1; k.paint(tint(P.dirt, 0x7a6f5b)); e < 0 ? k.quad([x - 6, G, 5.6], [x, 0, 5.6], [x, 0, 0], [x - 6, G, 0]) : k.quad([x, 0, 5.6], [x + 6, G, 5.6], [x + 6, G, 0], [x, 0, 0]); }
  k.paint(tint(P.white, 0xcfcabb)); for (let i = 0; i < 26; i++) { const x = -23.5 + i * 1.96; if (Math.abs(x) < 6.4) continue; k.box(0.09, 1.0, 0.09, x, 0, 5.62); } for (const [a, b] of [[-23.5, -6.6], [6.6, 25.6]]) for (const y of [0.42, 0.86]) k.beam([a, y, 5.62], [b, y, 5.62], 0.04, 0.08);
  // The shed. It has seen people off and it has seen people not go.
  k.push().move(0, 0, 7.4); const W = tint(P.sage, 0x5f7466, { m: M.wood, vary: 0.05 }); k.paint(W); bar(k, -6, 6, 0, 2.7, -0.0 + 1.0, 1.12, ''); for (const x of [-6, 5.88]) bar(k, x, x + 0.12, 0, 2.7, -1.5, 1.0, ''); k.paint(tint(W, 0xc9bc97)); card(k, -5.88, 0, 5.88, 2.7, 0.99); k.pop(); k.push().move(0, 0, 7.4).turn(Math.PI); k.paint(tint(P.cream, 0xcdbf9b)); card(k, -5.88, 0.9, 5.88, 2.7, -0.985); k.paint(tint(P.sage, 0x4d6256)); card(k, -5.88, 0, 5.88, 0.9, -0.98); k.pop();
  for (const x of [-5.9, -2, 2, 5.9]) post(k, x, 0, 2.62, 5.82, tint(P.cream, 0xc9bb95), 0.13, true); gabled(k, tint(P.shingle, 0x4e4944), -6.6, 6.6, 4.9, 8.9, 2.7, 3.9, 'x'); k.paint(tint(P.cream, 0xcbbd97)); k.quad([-6.4, 2.68, 5.0], [6.4, 2.68, 5.0], [6.4, 2.68, 8.5], [-6.4, 2.68, 8.5], true);
  k.paint(tint(P.timber, 0x6d5139)); k.box(4.6, 0.055, 0.42, -2.4, 0.44, 8.06).box(4.6, 0.34, 0.05, -2.4, 0.6, 8.3); for (const x of [-4.4, -2.4, -0.4]) k.box(0.08, 0.44, 0.36, x, 0, 8.06); k.at(2.6, 0, 8.36, Math.PI, k => { k.paint(tint(P.timber, 0x5a4634)); bar(k, -0.75, 0.75, 1.05, 2.05, 0, 0.04, 'b'); k.paint(P.paper); card(k, -0.68, 1.1, 0.68, 2.0, 0.045); k.paint({ c: 0x2f3a44, m: M.paper, vary: 0 }); k.letters('TRAINS', 0.12, 0, 1.83, 0.047, { weight: 0.02, track: 0.3 }); for (const [i, t] of ['6:58  UP', '12:14  DOWN', '6:31  DOWN', 'SUNDAYS  WALK'].entries()) k.letters(t, 0.075, 0, 1.66 - i * 0.14, 0.047, { weight: 0.011, track: 0.12 }); }); cardSign(k, 4.4, 1.5, 8.37, 0.4, 0.26, ['LOST PROPERTY', 'ASK TEO'], { size: 0.035, ink: 0x3a3a3a });
  // A seat out in the open, for people who would rather see it coming.
  k.at(-3.3, 0, 2.7, 0, k => { k.paint(IRON); for (const x of [-0.72, 0.72]) { pipe(k, [[x, 0, -0.24], [x, 0.42, -0.22], [x, 0.44, 0.2], [x, 0.86, 0.32]], 0.022, 5); rod(k, [x, 0, 0.24], [x, 0.43, 0.18], 0.022, 5); } k.paint(tint(LIVERY, 0x2f5a55)); for (let i = 0; i < 4; i++) k.box(1.7, 0.03, 0.09, 0, 0.44, -0.19 + i * 0.115); for (const y of [0.6, 0.74]) k.push().move(0, y, 0.25 + (y - 0.44) * 0.27).pitch(-0.26).box(1.7, 0.09, 0.025, 0, 0, 0).pop(); k.solid(1.7, 0.6, 0, 0, 0, 0.8); });
  // Two milk cans, a barrow, a parcel for somebody who hasn't come for it.
  k.paint(tint(P.alloy, 0x8f938f)); for (const [x, z] of [[-6.1, 4.7], [-5.6, 4.95]]) k.lathe([[0.17, 0], [0.18, 0.42], [0.1, 0.55], [0.1, 0.64], [0.13, 0.66], [0.02, 0.69]], 12, x, 0, z); k.at(6.2, 0, 4.7, 0.5, k => { k.paint(tint(P.timber, 0x7b5a3d)); k.box(1.25, 0.05, 0.62, 0, 0.42, 0); for (const z of [-0.26, 0.26]) k.beam([-0.62, 0.44, z], [-1.15, 0.86, z], 0.045); k.paint(IRON); for (const z of [-0.36, 0.36]) k.push().move(0.35, 0.21, z).pitch(HALF).torus(0.2, 0.018, 0, 0, 0, 14, 4).pop(); k.paint(tint(P.paper, 0xb79a6a)).soft(0.42, 0.26, 0.32, 0.15, 0.47, 0, 0.015); k.paint(P.rope); rod(k, [-0.06, 0.732, 0], [0.36, 0.732, 0], 0.006, 4); rod(k, [0.15, 0.732, -0.16], [0.15, 0.732, 0.16], 0.006, 4); });
  // Lamps, with a skirt each, and the clock hung where everybody will look at it.
  for (const x of [-9.5, 7.4, 18]) { k.paint(LIVERY); k.lathe([[0.11, 0], [0.09, 0.3], [0.045, 0.42], [0.038, 2.9]], 9, x, 0, 4.9, { caps: false }); pipe(k, [[x, 2.85, 4.9], [x, 3.1, 4.85], [x, 3.15, 4.5]], 0.022, 5); k.paint(tint(P.white, 0xd9d4c2)).lathe([[0.27, -0.02], [0.08, 0.14], [0.03, 0.2]], 13, x, 2.98, 4.42, { caps: false }); bulb(k, x, 2.96, 4.42, 0.06); k.light(x, 2.7, 4.2, { r: 9, p: 0.95, name: 'station.lamp' }); }
  k.at(2.55, 0, 1.75, 0, k => { k.paint(LIVERY).lathe([[0.12, 0], [0.09, 0.34], [0.05, 0.46], [0.042, 2.35]], 10, 0, 0, 0, { caps: false }); k.push().move(0, 2.6, 0).pitch(HALF).lathe([[0.31, -0.1], [0.33, -0.08], [0.33, 0.08], [0.31, 0.1]], 26, 0, 0, 0, { caps: false }); k.pop(); for (const f of [0, Math.PI]) k.at(0, 2.6, 0, f, k => { k.push().pitch(HALF).paint(tint(P.paper, 0xefe7d0, { glow: 0.22 })).lathe([[0.31, 0.1], [0.001, 0.1]], 26, 0, 0, 0, { caps: false }).pop(); k.paint(P.black); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 3 ? 0.03 : 0.06; rod(k, [Math.sin(a) * (0.285 - q), Math.cos(a) * (0.285 - q), 0.103], [Math.sin(a) * 0.285, Math.cos(a) * 0.285, 0.103], i % 3 ? 0.004 : 0.008, 3); } }); k.anchor('station.clock', 0, 2.6, 0.106); k.light(0, 2.6, 0.6, { r: 3, p: 0.35, name: 'station.dial' }); });
  k.floor(50, 5.6, 1, 0, 2.8).floor(12, 3.2, 0, 0, 7.0).floor(7, 2.2, -0.6, FLOOR, TRACK).solid(0.3, 0.3, 2.55, 1.75, 0, 2.6).solid(12, 0.2, 0, 8.5, 0, 2.6).solid(0.2, 2.6, -6, 7.2, 0, 2.6).solid(0.2, 2.6, 6, 7.2, 0, 2.6).solid(1.3, 0.8, 6.2, 4.7, 0, 0.8).zone('station', 50, 6, 12, 1, 0, 4, 1, 'open');
}
/** Across the rails, for reading after. */
function board(k: Kit) {
  k.at(-0.2, G, -5.6, 0, k => { k.paint(tint(P.timber, 0x54463a)); for (const x of [-2.1, 2.1]) k.box(0.14, 2.75, 0.14, x, 0, -0.08); k.paint(LIVERY); bar(k, -2.35, 2.35, 1.62, 2.62, -0.02, 0.05, ''); k.paint(tint(P.cream, 0xe6dabb, { glow: 0.05 })); bar(k, -2.3, 2.3, 2.55, 2.58, 0.05, 0.056, 'b'); bar(k, -2.3, 2.3, 1.66, 1.69, 0.05, 0.056, 'b'); k.letters('BELLWETHER ROAD', 0.34, 0, 2.1, 0.056, { weight: 0.05, track: 0.12 }).letters('CHANGE HERE', 0.15, 0, 1.8, 0.056, { weight: 0.022, track: 0.34 }); });
  k.anchor('station.board', -0.2, 1.2, -5.55);
}
/** opt.train: in, or gone. */
export function station(opt?: Opt): Mesh {
  const k = bench(5400), here = String(opt?.train ?? 'in') === 'in'; dip(k); country(k); line(k); platform(k); board(k);
  if (here) { coach(k, -9, 11.6, true); coach(k, 12.4, 30, false); k.anchor('station.train', 0.1, 1.45, TRACK + HULL); }
  else {
    // Two red lamps and a yellow window, about as far off as you'd have to have been earlier.
    const x = 66; k.at(x, 0, TRACK, -HALF, k => { k.paint(LIVERY); bar(k, -HULL, HULL, G + 0.6, EAVE, -14, 0, ''); k.paint(tint(LIVERY, 0x3a3733)); bar(k, -HULL - 0.06, HULL + 0.06, EAVE, EAVE + 0.4, -14, 0.06, ''); k.paint({ c: 0xf0b264, m: M.lamp, glow: 0.9, vary: 0 }); card(k, -0.34, 1.0, 0.34, 1.95, 0.02); k.paint(tint(P.lampRed, 0xff4a2a, { glow: 1 })); for (const s of [-1, 1]) k.ball(0.17, 0.17, 0.08, s * 1.0, 0.4, 0.06, 9, 6); }); k.light(x - 2, 0.6, TRACK, { c: 0xff5a3a, r: 9, p: 0.8, name: 'station.tail' });
    k.anchor('station.train', 40, 1.3, TRACK);
  }
  k.mark('station.view', 0.15, 0, 4.55, Math.PI).mark('station.a', -1.25, 0, 1.15, 2.5).mark('station.b', 0.05, 0, 0.95, 2.62).mark('station.c', 1.4, 0, 1.2, 2.75).mark('station.bench', -3.0, 0, 2.62, Math.PI, 'sit', 0.47).mark('station.bench1', -3.7, 0, 2.62, Math.PI, 'sit', 0.47).mark('station.edge', -2.1, 0, 0.75, 2.4).mark('station.shed', 1.2, 0, 6.4, Math.PI)
    .mark('station.in0', -1.32, FLOOR, TRACK + 0.72, HALF, 'sit', 0.45).mark('station.in1', 0.28, FLOOR, TRACK + 0.72, -HALF, 'sit', 0.45).mark('station.in2', 1.2, FLOOR, TRACK + 0.72, HALF, 'sit', 0.45).mark('station.door', -2.9, FLOOR, TRACK + 1.02, 0.1); k.anchor('station.seat', -3.35, 0.5, 2.6);
  return here ? weldAll([k.build(), shifted(locomotive(), 37.6, G, TRACK)]) : k.build();
}
/** Moved over, with what it carries. */
function shifted(m: Mesh, x: number, y: number, z: number): Mesh { for (let i = 0; i < m.position.length; i += 3) { m.position[i] += x; m.position[i + 1] += y; m.position[i + 2] += z; } return m; }
