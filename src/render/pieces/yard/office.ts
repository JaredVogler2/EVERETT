// The office, on top of the stores, where the whole floor can be seen by anyone
// who turns round. Two partners, one room. The line down the middle of it is
// real. There are two kettles.
import { Kit, M, weld, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, bars, broom, bucket, calendar, chair, coat, coil, crate, deskLamp, dip, disc, hash, hat, jar, mark2, mix, mug, papers, pendant, pipe, plate, rod, scrawl, sheeted, shelves, smear, tin, tint, type Rect } from './bits.ts';
import { hallFills, working } from './frame.ts';
import { HALL_EYES, hallShade, settle, type Fill } from './light.ts';
import type { Eyes } from './thrift.ts';
import { CATWALK, H, LADDER, LOOKOUT, OFFICE, STAIR, UP, Y, flag } from './plan.ts';

/** The office is looked into from the floor, from its own floor, and from the yard through the lookout. */
const ROOM_EYES: Eyes = { ...HALL_EYES, y1: OFFICE.head, z1: H.z1 + 1 };
const { PI } = Math, { x0: X0, x1: X1, z0: Z0, z1: Z1, head: TOP } = OFFICE;
/** Where his half stops and his half starts, and the middle of the desks along it. */
const LINE = -305.2, DZ = 0.65;
const GUS = { wall: { c: 0xcfae74, m: M.wood, vary: 0.02 } as Paint, dado: { c: 0x7b4d38, m: M.wood, vary: 0.04 } as Paint }, LINUS = { wall: { c: 0xb4c0ab, m: M.wood, vary: 0.02 } as Paint, dado: { c: 0x4d655f, m: M.wood, vary: 0.04 } as Paint };
const SILL = UP + 0.9, HEAD = UP + 2.1, LONG = { z0: -2.0, z1: 6.0 }, DOORWAY = { x0: -309.35, x1: -308.45, h: 2.05 }, PORT = [[-307.7, -305.75], [-304.65, -302.7]] as const;

export function office(o?: Options): Mesh {
  const k = new Kit(5570), lid = new Kit(5571), open = flag(o, 'lit', working(o, 0)); k.ground(UP, 0.5, 0.66);
  room(k, open); ceiling(lid); desks(k, open); north(k); waiting(k); south(k); edges(k, open); stair(k);
  const fills: Fill[] = open ? [{ at: [LINE, UP + 1.5, DZ], p: 1.7, r: 7 }, { at: [LINE - 0.5, UP + 1.2, DZ + 0.4], p: 0.5, r: 3 }, { at: [LINE + 0.5, UP + 1.2, DZ - 0.4], p: 0.5, r: 3 }, { at: [-302.0, UP + 1.3, 3.6], p: 0.9, r: 4 }] : [];
  k.zone('office', X1 - X0, TOP - UP, Z1 - Z0, (X0 + X1) / 2, UP - 0.1, (Z0 + Z1) / 2, 0.34, 'wood');
  const dim = (x: number, y: number, z: number, nx: number, ny: number): number => y > UP - 0.05 && x < X1 + 0.02 && z > Z0 - 0.02 ? 0.9 : hallShade(x, y, z, nx, ny);
  // A shade keeps its light off the ceiling, so the ceiling is settled on its own.
  return weld([settle(k.build(), { fills: [...hallFills(o), ...fills], dim, eyes: ROOM_EYES }), settle(lid.build(), { eyes: ROOM_EYES, fills: open ? [{ at: [LINE, UP + 0.7, DZ], p: 0.9, r: 7 }] : [], dim: () => 0.55 })]);
}

/** Floor, walls, ceiling. Each partner chose his own paint, and neither has mentioned the other's. */
function room(k: Kit, open: boolean) {
  const mid = LINE - X0, w = X1 - X0, d = Z1 - Z0, side = (x: number) => x < LINE ? GUS : LINUS;
  // His boards, his linoleum, and a brass strip that took a whole Sunday.
  k.noGround(); for (let i = 0; i < 24; i++) { const a = X0 + mid * i / 24, b = X0 + mid * (i + 1) / 24 - 0.008; let z = Z0 as number; while (z < Z1 - 0.01) { const l = Math.min(Z1 - z, 2.6 + hash(i, z) * 2.4); k.paint({ ...tint(Q.top, 0x5f4a3a, 0.36 + hash(i, z, 2) * 0.34), vary: 0.03 }).quad([a, UP, z + l - 0.006], [b, UP, z + l - 0.006], [b, UP, z], [a, UP, z]); z += l; } }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 11; j++) { const s = 0.9, a = LINE + 0.03 + i * s, b = Math.min(X1, a + s), z = Z0 + j * d / 11; k.paint({ c: (i + j) % 2 ? 0x74857a : 0x97a292, m: M.paint, vary: 0.05 }).quad([a, UP, z + d / 11], [b, UP, z + d / 11], [b, UP, z], [a, UP, z]); }
  k.paint({ c: 0x2b2019, m: M.wood, vary: 0 }).quad([X0, UP - 0.006, Z1], [X1, UP - 0.006, Z1], [X1, UP - 0.006, Z0], [X0, UP - 0.006, Z0]);
  k.paint(P.brass).box(0.035, 0.006, d, LINE, UP, (Z0 + Z1) / 2, { bottom: true }); k.floor(w, d + 0.3, (X0 + X1) / 2, UP, (Z0 + Z1) / 2 - 0.1);
  k.at(LINE, UP + 0.006, 4.55, 0.4, k => { bucket(k, Q.galv, { c: 0x6f7f7c, m: M.glass }); k.solid(0.3, 0.3, 0, 0, 0, 0.35, true); }); k.anchor('office.leak', LINE, UP + 0.2, 4.55);
  // Two hangar walls, lined. West has the evening, south has everything that needed a nail.
  const rows = [UP, UP + 1.0, TOP], lining = (paint: (s: number) => typeof GUS) => ({ sheet: 0.3, lap: 0, raw: true, paint: (c: number, r: number) => { const q = paint((c + 0.5) * 0.3); return tint(r ? q.wall : q.dado, r ? 0x8c7a58 : 0x2b2a26, hash(c, r, 7) * (r ? 0.14 : 0.24)); } });
  k.at(X0 + 0.05, 0, Z1, PI / 2, k => { const holes: Rect[] = [[-1.7, 2.2], [3.2, 7.0]].map(([a, b]) => ({ a: Z1 - b, b: Z1 - a, y0: 6.35, y1: 8.05 })); sheeted(k, d, rows, () => TOP, holes, lining(() => GUS)); k.paint(P.timber).box(d, 0.05, 0.03, d / 2, UP + 0.98, 0.012).box(d, 0.13, 0.024, d / 2, UP, 0.012, { bottom: true }); for (const h of holes) k.box(h.b - h.a + 0.16, 0.045, 0.17, (h.a + h.b) / 2, h.y0 - 0.045, 0.05); });
  k.at(X1, 0, Z1 - 0.06, PI, k => { const s = X1 - LINE, h: Rect = { a: X1 - LOOKOUT.x1, b: X1 - LOOKOUT.x0, y0: UP, y1: LOOKOUT.head }; sheeted(k, w, rows, () => TOP, [h], { ...lining(q => q < s ? LINUS : GUS), split: [s] }); k.paint(P.timber); for (const [a, b] of [[0, h.a], [h.b, w]]) k.box(b - a, 0.05, 0.03, (a + b) / 2, UP + 0.98, 0.012).box(b - a, 0.13, 0.024, (a + b) / 2, UP, 0.012, { bottom: true }); for (const q of [h.a - 0.04, h.b + 0.04]) k.box(0.1, LOOKOUT.head - UP, 0.05, q, UP, 0.02, { bottom: true }); k.box(h.b - h.a + 0.24, 0.12, 0.06, (h.a + h.b) / 2, LOOKOUT.head, 0.025); });
  lookout(k);
  // Partition walls, a hand thick, with the outside left as the hall found it.
  const outer = (c: number, r: number) => r ? tint(P.cream, 0x9c8c6a, 0.1 + hash(c, r, 5) * 0.2) : tint(Q.dado, 0x2f3f38, 0.1 + hash(c, 3) * 0.28);
  k.at(X1, 0, Z1, PI / 2, k => { const h: Rect[] = [{ a: Z1 - LONG.z1, b: Z1 - LONG.z0, y0: SILL, y1: HEAD }]; sheeted(k, d, [UP - 0.05, UP + 0.86, TOP + 0.1], () => TOP + 0.1, h, { sheet: 0.28, lap: 0, raw: true, paint: outer }); k.push().move(d, 0, -0.1).turn(PI); sheeted(k, d, rows, () => TOP, h.map(q => ({ ...q, a: d - q.b, b: d - q.a })), lining(() => LINUS)); k.pop();
    k.paint(P.timber).box(d + 0.1, 0.36, 0.14, d / 2, UP - 0.36, 0.0).box(d + 0.1, 0.12, 0.2, d / 2, TOP + 0.06, -0.03); for (const y of [SILL - 0.05, HEAD]) k.box(h[0].b - h[0].a + 0.2, 0.06, 0.24, (h[0].a + h[0].b) / 2, y, -0.03); for (const s of [0.05, h[0].a - 0.03, h[0].b + 0.03, d - 0.05]) k.box(0.1, TOP - UP, 0.13, s, UP, -0.04, { top: true, bottom: true });
    // One sash is always out, for shouting. The rest are for being seen not to.
    const n = 5, ws = (h[0].b - h[0].a) / n; k.paint(P.white); for (let i = 0; i < n; i++) { k.push().move(h[0].a + ws * i, SILL, -0.04); if (i === 3) k.move(0, HEAD - SILL, 0).pitch(-0.55).move(0, SILL - HEAD, 0); bars(k, ws, HEAD - SILL, 3, 2, 0.028, 0.035, 0.05); k.pop(); }
    k.paint({ c: 0x4a2c22, m: 0, vary: 0 }).letters('MARROW & VANE', 0.36, d / 2 + 0.2, UP + 0.25, 0.004, { weight: 0.062, track: 0.5 }); k.paint({ c: 0xa98244, m: 0, vary: 0 }).letters('MARROW & VANE', 0.36, d / 2 + 0.19, UP + 0.262, 0.006, { weight: 0.045, track: 0.5 }); k.solid(d, 0.16, d / 2, -0.05, UP - 0.3, 3.0); });
  k.at(X0, 0, Z0, 0, k => { const door: Rect = { a: DOORWAY.x0 - X0, b: DOORWAY.x1 - X0, y0: UP, y1: UP + DOORWAY.h }, h: Rect[] = [door, ...PORT.map(([a, b]) => ({ a: a - X0, b: b - X0, y0: SILL, y1: HEAD }))]; sheeted(k, w, rows, () => TOP, h, { ...lining(q => q < mid ? GUS : LINUS), split: [mid] }); k.push().move(w, 0, -0.1).turn(PI); sheeted(k, w, [UP - 0.05, UP + 0.86, TOP + 0.1], () => TOP + 0.1, h.map(q => ({ ...q, a: w - q.b, b: w - q.a })), { sheet: 0.28, lap: 0, raw: true, paint: outer }); k.pop();
    k.paint(P.timber).box(w + 0.1, 0.36, 0.14, w / 2, UP - 0.36, -0.1).box(w + 0.1, 0.12, 0.2, w / 2, TOP + 0.06, -0.07); for (const q of h.slice(1)) for (const y of [SILL - 0.05, HEAD]) k.box(q.b - q.a + 0.2, 0.06, 0.2, (q.a + q.b) / 2, y, -0.05); for (const s of [door.a - 0.04, door.b + 0.04]) k.box(0.08, DOORWAY.h, 0.16, s, UP, -0.05, { bottom: true }); k.box(1.06, 0.1, 0.16, (door.a + door.b) / 2, UP + DOORWAY.h, -0.05);
    k.paint(P.white); for (const q of h.slice(1)) { k.push().move(q.a, SILL, -0.05); bars(k, q.b - q.a, HEAD - SILL, 3, 2, 0.028, 0.035, 0.05); k.pop(); }
    // His blind is down to where it has always been.
    k.paint({ c: 0xc7bda1, m: M.cloth, vary: 0.02 }).box(1.9, 0.52, 0.012, h[2].a + (h[2].b - h[2].a) / 2, HEAD - 0.5, 0.04).box(1.92, 0.05, 0.05, h[2].a + (h[2].b - h[2].a) / 2, HEAD, 0.05); k.paint(P.rope); rod(k, [h[2].b - 0.2, HEAD - 0.5, 0.05], [h[2].b - 0.2, HEAD - 0.72, 0.05], 0.004, 3);
    // Open, and wedged. The glass has both names on it in the order they were painted.
    k.push().move(door.a, UP + 0.015, 0.0).turn(-1.42); k.paint({ ...tint(Q.dado, 0x9a5a3c, 0.55), vary: 0.03 }).box(0.86, 0.95, 0.045, 0.43, 0, 0).box(0.1, 1.06, 0.045, 0.05, 0.95, 0).box(0.1, 1.06, 0.045, 0.81, 0.95, 0).box(0.86, 0.12, 0.045, 0.43, 1.9, 0); k.paint({ c: 0x9aa9a0, m: M.paper, vary: 0.01 }).sheet([0.1, 0.95, 0], [0.76, 0.95, 0], [0.76, 1.9, 0], [0.1, 1.9, 0]); for (const f of [0, 1]) { k.push(); if (f) k.move(0.86, 0, 0).turn(PI); if (f) k.paint({ c: 0x2f2a26, m: 0, vary: 0 }).letters('MARROW', 0.075, 0.43, 1.56, 0.004, { weight: 0.013 }).letters('&', 0.075, 0.43, 1.44, 0.004, { weight: 0.012 }).letters('VANE', 0.075, 0.43, 1.32, 0.004, { weight: 0.013 }).letters('KNOCK', 0.045, 0.43, 0.8, 0.0245, { weight: 0.008 }); k.paint(P.brass).ball(0.028, 0.028, 0.028, f ? 0.07 : 0.79, 0.98, 0.05, 7, 5); k.pop(); } k.pop();
    k.paint(Q.topOld).push().move(door.a + 0.14, UP, 0.86).turn(-0.2).box(0.05, 0.05, 0.16).pop();
    for (const [a, b] of [[0, door.a], [door.b, w]]) k.solid(b - a, 0.16, (a + b) / 2, -0.05, UP - 0.3, 3.0); });
  k.paint(P.timber).box(0.12, TOP - UP, 0.12, X0 + 0.08, UP, Z1 - 0.09, { top: true, bottom: true });
  // The light over the desks hangs on neither side of it.
  k.openSky(1); pendant(k, LINE, UP + 1.86, DZ, TOP, { r: 0.24, lit: open, c: { ...P.river, m: M.metal }, light: { r: 8, p: 1.7, name: 'office' }, glow: 0.35, drop: 0.34 });
}

/** The box on the outside of the wall. From in here a man can see the gate, the scrap and anybody he has fallen out with. */
function lookout(k: Kit) {
  const { x0, x1, z1, head } = LOOKOUT, z0 = Z1 - 0.06, cx = (x0 + x1) / 2; for (let i = 0; i < 6; i++) { const a = z0 + (z1 - z0) * i / 6; k.paint({ ...tint(Q.top, 0x5f4a3a, 0.4 + hash(i, 61) * 0.3), vary: 0.03 }).quad([x0, UP, a + (z1 - z0) / 6 - 0.005], [x1, UP, a + (z1 - z0) / 6 - 0.005], [x1, UP, a], [x0, UP, a]); } k.paint({ ...GUS.wall, c: 0xa9966e }).quad([x0, head, z0], [x1, head, z0], [x1, head, z1], [x0, head, z1]);
  for (const e of [-1, 1]) k.at(e < 0 ? x0 : x1, UP, e < 0 ? H.z1 + 0.02 : z0, e < 0 ? PI / 2 : -PI / 2, k => { const d = H.z1 + 0.02 - z0; k.paint(GUS.wall).quad([0, 0, 0], [d, 0, 0], [d, head - UP, 0], [0, head - UP, 0]); k.paint({ c: 0x4b463d, m: M.ground, vary: 0 }); k.letters(e < 0 ? 'G' : 'L', 0.075, d / 2, 1.66, 0.003, { weight: 0.012 }); for (let i = 0; i < 17 - (e < 0 ? 0 : 1); i++) { const q = i % 5, y = 1.52 - Math.floor(i / 5) * 0.1; if (q < 4) mark2(k, [d / 2 - 0.1 + q * 0.04, y], [d / 2 - 0.095 + q * 0.04, y + 0.065], 0.008, 0.003); else mark2(k, [d / 2 - 0.115, y + 0.01], [d / 2 + 0.045, y + 0.055], 0.008, 0.0035); } });
  k.at(x0 + 0.09, LOOKOUT.sill + 0.02, z1 - 0.2, 0.9, k => { k.paint(P.black).push().move(0, 0.034, 0); for (const s of [-1, 1]) k.push().move(s * 0.035, 0, 0).pitch(PI / 2).cyl(0.026, 0.12, 0, -0.06, 0, 8, 0.034).pop(); k.box(0.04, 0.02, 0.05, 0, -0.01, 0).pop(); });
  k.floor(x1 - x0, z1 - z0 + 0.1, cx, UP, (z0 + z1) / 2 - 0.05).solid(x1 - x0 + 0.2, 0.1, cx, z1, UP, 2).solid(0.1, z1 - H.z1, x0 - 0.03, (z1 + H.z1) / 2, UP, 2).solid(0.1, z1 - H.z1, x1 + 0.03, (z1 + H.z1) / 2, UP, 2).mark('office.sill', cx, UP, z1 - 0.52, 1.5);
}
/** Boards and joists. It has been leaking since the spring, on the line exactly. Each believes it is on the other's side. */
function ceiling(k: Kit) {
  const d = Z1 - Z0; for (let i = 0; i < 14; i++) { const a = Z0 + d * i / 14, b = a + d / 14 - 0.012; for (const [x0, x1] of [[X0, LINE], [LINE, X1]]) {
    k.paint({ ...tint((x0 < LINE - 1 ? GUS : LINUS).wall, 0x8f8467, 0.42 + hash(i, x0) * 0.2), vary: 0.015 }); if (b < 4.06 || a > 5.18) { k.quad([x0, TOP, a], [x1, TOP, a], [x1, TOP, b], [x0, TOP, b]); continue; }
    const from = k.vertices, s = x0 < LINE - 1 ? -1 : 1, xs = [0, 0.22, 0.46, 0.78].map(e => LINE + s * e).concat(s < 0 ? X0 : X1).sort((p, q) => p - q); k.skin(xs.map(x => [b, b - (b - a) / 3, a + (b - a) / 3, a].map((z): V3 => [x, TOP, z])), { closed: false }); smear(k, from, [LINE + 0.05, TOP, 4.62], [0.76, 1, 0.62], 0x564325, 0.8); } }
  k.paint({ c: 0x3a3126, m: M.wood, vary: 0 }).quad([X0, TOP + 0.006, Z0], [X1, TOP + 0.006, Z0], [X1, TOP + 0.006, Z1], [X0, TOP + 0.006, Z1]);
  k.paint(Q.beam); for (let i = 0; i < 6; i++) { const z = Z0 + 0.95 + i * 1.64; k.box(X1 - X0, 0.16, 0.1, (X0 + X1) / 2, TOP - 0.16, z, { top: true }); }
}
/** Where customers wait, and where an electrician can sleep if she has thought about it. */
function waiting(k: Kit) {
  const x = -309.0, z = 3.72;
  k.noGround(); k.at(x, UP + 0.004, z, 0.05, k => { const q = (x: number, z: number, y: number, c: number) => k.paint({ c, m: M.cloth, vary: 0.02 }).quad([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]); q(1.75, 1.3, 0, 0x5a3d33); q(1.62, 1.17, 0.002, 0x9a7a4e); q(1.55, 1.1, 0.004, 0x34424c); q(1.0, 0.62, 0.006, 0x6b4438); q(0.9, 0.52, 0.008, 0x415058); for (const s of [-1, 1]) for (let i = 0; i < 10; i++) k.paint({ c: 0xb7a582, m: M.cloth, vary: 0.1 }).quad([s * 1.75 + (s < 0 ? -0.08 : 0), 0.001, -1.17 + i * 0.26], [s * 1.75 + (s < 0 ? 0 : 0.08), 0.001, -1.17 + i * 0.26], [s * 1.75 + (s < 0 ? 0 : 0.08), 0.001, -1.27 + i * 0.26], [s * 1.75 + (s < 0 ? -0.08 : 0), 0.001, -1.27 + i * 0.26]); });
  // Three that do not match. The middle one has a bolt in it.
  k.ground(UP, 0.5, 0.66); k.at(x - 0.66, UP, z + 0.01, PI / 2 - 0.04, k => chair(k, P.sage)); k.at(x, UP, z - 0.02, PI + 0.05, k => { chair(k, Q.topOld); k.paint(P.steel).cyl(0.016, 0.022, 0.12, 0.45, -0.1, 6).cyl(0.03, 0.006, 0.12, 0.45, -0.1, 8); }); k.at(x + 1.0, UP, z + 0.02, -PI / 2 + 0.09, k => chair(k, { ...P.mustard, c: 0xa9853f }));
  k.solid(2.4, 0.42, x + 0.16, z, UP, 0.8).mark('office.chairs', x, UP, z, PI / 2, 'sit', 0.46);
  chests(k);
}
/** Eleven tea chests. Nine years of paper and two years of what to do about the paper. */
function chests(k: Kit) {
  const one = (n: number, x: number, z: number, y: number, a: number, open = false) => k.at(x, UP + y, z, PI / 2 + a, k => {
    const w = 0.43, h = 0.5; k.paint({ c: [0xb08f62, 0xa5845a, 0xbb9a6b, 0x9a7b55][n % 4], m: M.wood, vary: 0.03 }).box(w, h, w, 0, 0, 0, { bottom: true, top: open }); k.paint({ c: 0x8b8574, m: M.metal, vary: 0.06 });
    for (const s of [0, 1]) { k.push(); if (s) k.turn(PI / 2); const f = w / 2 + 0.002; for (const e of [-1, 1]) k.quad([e * (w / 2) - (e > 0 ? 0.03 : 0), 0, f], [e * (w / 2) + (e < 0 ? 0.03 : 0), 0, f], [e * (w / 2) + (e < 0 ? 0.03 : 0), h, f], [e * (w / 2) - (e > 0 ? 0.03 : 0), h, f]); k.quad([-w / 2, h - 0.03, f + 0.001], [w / 2, h - 0.03, f + 0.001], [w / 2, h, f + 0.001], [-w / 2, h, f + 0.001]); k.pop(); }
    k.paint({ c: 0x3a3129, m: M.ground, vary: 0 }).push().move((hash(n) - 0.5) * 0.08, 0.17 + hash(n, 2) * 0.06, w / 2 + 0.003).roll((hash(n, 3) - 0.5) * 0.12).letters(String(n), 0.15, 0, 0, 0, { weight: 0.02 }).pop();
    if (!open) return;
    k.paint(Q.boardDark); for (let i = 0; i < 4; i++) k.push().turn(i * PI / 2).quad([w / 2, 0.36, -w / 2 + 0.008], [-w / 2, 0.36, -w / 2 + 0.008], [-w / 2, h, -w / 2 + 0.008], [w / 2, h, -w / 2 + 0.008]).pop();
    for (let i = 0; i < 6; i++) k.paint({ c: [0xe4dac0, 0xcdbf9c, 0xd8d2c0][i % 3], m: M.paper, vary: 0.05 }).push().move((hash(i, 4) - 0.5) * 0.1, 0.38 + i * 0.017, (hash(i, 5) - 0.5) * 0.08).turn((hash(i, 6) - 0.5) * 0.7).box(0.24, 0.016, 0.32, 0, 0, 0, { bottom: true }).pop();
    k.paint({ c: 0xa98a5e, m: M.wood, vary: 0.04 }).push().move(0.02, 0.0, -w / 2 - 0.13).pitch(-0.24).box(0.43, 0.43, 0.012).pop(); k.anchor('office.chest', 0, 0.49, 0); });
  [1, 2, 3, 4, 5, 6].forEach((n, i) => one(n, X0 + 0.3 + hash(n) * 0.04, 1.62 + i * 0.468, 0, (hash(n, 7) - 0.5) * 0.09)); ([[7, 1.82], [8, 2.42], [10, 3.18], [11, 3.72]] as const).forEach(([n, z]) => one(n, X0 + 0.29 + hash(n) * 0.05, z, 0.5, (hash(n, 7) - 0.5) * 0.2)); one(9, -310.72, 1.98, 0, 0.42, true);
  k.solid(0.5, 2.9, X0 + 0.28, 2.8, UP, 1).solid(0.5, 0.5, -310.72, 1.98, UP, 0.6);
}
/** Drawers either side of the knees. The person sits at +Z. */
function desk(k: Kit, top: Paint, out: number) {
  k.paint(top).box(1.72, 0.045, 0.82, 0, 0.715, 0); k.paint({ ...top, c: mix(top.c, 0x2b2422, 0.25) }); for (const s of [-1, 1]) k.box(0.42, 0.66, 0.74, s * 0.62, 0.055, 0, { top: true, bottom: true }); k.box(0.82, 0.5, 0.025, 0, 0.215, -0.33, { bottom: true });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = s === 1 && i === 2 ? out : 0; k.paint({ ...top, vary: 0.12 }).box(0.37, 0.185, 0.02 + p, s * 0.62, 0.085 + i * 0.21, 0.375 + p / 2); k.paint(P.brass).box(0.1, 0.018, 0.02, s * 0.62, 0.17 + i * 0.21, 0.395 + p); } k.solid(1.72, 0.82, 0, 0, 0, 0.8);
}
/** A chair that turns. Front toward +Z. */
function swivel(k: Kit, c: Paint, pad: Paint) {
  k.paint(c); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.5; k.beam([0, 0.13, 0], [Math.cos(a) * 0.27, 0.05, Math.sin(a) * 0.27], 0.045, 0.05); } k.paint(P.iron).cyl(0.03, 0.3, 0, 0.12, 0, 7); k.paint(c).soft(0.46, 0.045, 0.44, 0, 0.4, 0, 0.02); k.paint(pad).soft(0.4, 0.05, 0.38, 0, 0.44, 0.01, 0.022);
  k.paint(c); const n = 6; for (let i = 0; i < n; i++) { const a = PI + 0.55 + i / (n - 1) * (PI - 1.1), x = Math.cos(a), z = Math.sin(a); rod(k, [x * 0.2, 0.44, z * 0.19], [x * 0.25, 0.82, z * 0.25], 0.012, 4); } k.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = PI - 0.1 + i / 8 * (PI + 0.2); return [Math.cos(a) * 0.26, 0.72 + 0.12 * Math.sin(i / 8 * PI), Math.sin(a) * 0.26]; }), 0.022, 5);
}
function desks(k: Kit, open: boolean) {
  const T = 0.762;
  // Gus. If it is on the desk it is being dealt with.
  k.at(LINE - 0.42, UP, DZ, -PI / 2, k => {
    desk(k, Q.topOld, 0.16); const pile = (x: number, z: number, n: number, a: number) => { for (let i = 0; i < n; i++) { k.push().move(x + (hash(i, x) - 0.5) * 0.05, T + i * 0.022, z + (hash(x, i) - 0.5) * 0.04).turn(a + (hash(i, n) - 0.5) * 0.5); k.paint({ c: [0xe8dfc8, 0xd8c39a, 0xcdd2c0, 0xdfd6bf][i % 4], m: M.paper, vary: 0.04 }).box(0.22, 0.02, 0.3); k.pop(); } };
    pile(-0.62, -0.18, 6, 0.2); pile(-0.3, -0.26, 3, 0.9); pile(0.66, -0.12, 9, -0.1); k.push().move(0.02, T, 0.14).turn(-0.12); papers(k, 3, 0.3, 0.4); k.pop(); k.anchor('office.deed', 0.02, T + 0.01, 0.14);
    // Paperweight: the connecting rod that let go. It is a long story and he tells it well.
    k.push().move(-0.62, T + 0.145, -0.16).turn(0.8); k.paint(P.steel).box(0.15, 0.02, 0.025); for (const [x, r] of [[-0.1, 0.034], [0.09, 0.022]] as const) k.push().move(x, 0.01, 0).pitch(PI / 2).torus(r, 0.012, 0, 0, 0, 9, 4).pop(); k.pop();
    k.push().move(0.32, T, -0.24); deskLamp(k, P.sage, open, { r: 3.6, p: 0.8, name: 'gus' }); k.pop(); k.push().move(0.3, T, 0.2); mug(k, P.teal); k.pop(); k.push().move(-0.05, T, -0.24); tin(k, 0.04, 0.1, Q.ochre, true); k.paint(P.mustard); for (let i = 0; i < 5; i++) rod(k, [0, 0.05, 0], [Math.cos(i * 1.3) * 0.04, 0.19, Math.sin(i * 1.3) * 0.04], 0.004, 3); k.pop();
    // The end of a pie. There is usually the end of a pie.
    k.push().move(0.62, T, 0.24); k.paint({ c: 0xdad7ca, m: M.paint }).lathe([[0.06, 0], [0.105, 0.014], [0.1, 0.018]], 12); k.paint({ c: 0xb39061, m: M.stone }).prism([[0, 0], [0.08, 0.03], [0.055, 0.075]], 0.018, 0.035); k.pop();
  });
  k.at(LINE - 1.26, UP, DZ + 0.02, PI / 2 + 0.16, k => swivel(k, Q.topOld, Q.ochre)); k.mark('office.desk0', LINE - 1.24, UP, DZ, PI / 2, 'sit', 0.49);
  // Linus. If it is on the desk it is square to the edge.
  k.at(LINE + 0.42, UP, DZ, PI / 2, k => {
    desk(k, { ...Q.top, c: 0x94714c }, 0);
    k.paint({ c: 0x4c6258, m: M.cloth, vary: 0.02 }).box(0.66, 0.006, 0.42, -0.03, T, 0.16); k.paint({ ...Q.brown, vary: 0 }); for (const e of [-1, 1]) k.box(0.035, 0.01, 0.424, -0.03 + e * 0.315, T, 0.16); k.anchor('office.envelopes', -0.03, T + 0.008, 0.16);
    // Last year, and the year before. This year goes on top.
    for (const [y, c, a] of [[0, 0x35524f, 0], [0.036, 0x5a3f36, 0.02]] as const) { k.push().move(-0.08, T + y, -0.21).turn(a); k.paint({ c, m: M.cloth, vary: 0.03 }).box(0.4, 0.034, 0.27); k.paint(P.paper).box(0.385, 0.024, 0.004, 0.004, 0.005, 0.134, { bottom: true }).box(0.004, 0.024, 0.255, 0.199, 0.005, 0, { bottom: true }); k.pop(); } k.anchor('office.ledger', -0.08, T + 0.075, -0.21);
    // An adding machine that has never once been believed on the other side.
    k.push().move(-0.69, T, 0.04); k.paint({ c: 0x5b6a62, m: M.metal, vary: 0.02 }).skin([[-0.12, 0.12], [0.12, 0.12], [0.12, -0.16], [-0.12, -0.16]].map(([x, z]) => [x, z]).reduce((r, [x, z]) => { r[0].push([x, 0, z]); r[1].push([x, z > 0 ? 0.05 : 0.15, z]); return r; }, [[], []] as V3[][]), { flat: true, caps: true }); k.push().move(0, 0.101, -0.02).pitch(-PI / 2 + 0.343); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) k.paint({ c: j === 3 ? 0x9a5a4c : 0xe6dfcc, m: 0, vary: 0.03 }).box(0.03, 0.024, 0.012, -0.065 + j * 0.043, -0.09 + i * 0.042, 0, { bottom: true }); k.pop(); k.paint(P.black).push().move(0, 0.16, -0.12).roll(PI / 2).cyl(0.03, 0.18, 0, -0.09, 0, 8).pop();
    k.paint({ ...P.paper, vary: 0.02 }); const run: V3[] = [[0.0, 0.185, -0.1], [0, 0.215, -0.15], [0, 0.18, -0.21], [-0.1, 0.02, -0.24], [-0.24, 0.004, -0.2], [-0.265, -0.2, -0.18], [-0.27, -0.5, -0.2], [-0.29, -0.755, -0.16], [-0.42, -0.752, -0.02], [-0.6, -0.752, 0.04]]; for (let i = 0; i + 1 < run.length; i++) { const a = run[i], b = run[i + 1]; k.sheet([a[0], a[1], a[2] + 0.028], [b[0], b[1], b[2] + 0.028], [b[0], b[1], b[2] - 0.028], [a[0], a[1], a[2] - 0.028]); } k.pop();
    k.push().move(0.6, T, 0.18); k.paint(Q.galv); for (const z of [-0.12, 0.12]) k.box(0.34, 0.05, 0.008, 0, 0, z); k.box(0.008, 0.05, 0.24, -0.166, 0, 0).box(0.34, 0.005, 0.24); k.paint({ ...P.paper, vary: 0 }).box(0.3, 0.035, 0.21, 0.01, 0.006, 0); k.pop();
    k.push().move(0.6, T, -0.22).turn(PI); deskLamp(k, P.navy, open, { r: 3.6, p: 0.8, name: 'linus' }); k.pop(); k.paint(P.pale).box(0.32, 0.004, 0.03, -0.03, T, 0.392); k.anchor('office.desk', 0, T + 0.02, 0); });
  k.at(LINE + 1.24, UP, DZ, -PI / 2, k => { swivel(k, { ...Q.top, c: 0x7a5c40 }, { ...P.teal, m: M.cloth }); }); k.mark('office.desk1', LINE + 1.24, UP, DZ, -PI / 2, 'sit', 0.49).mark('office.linus', LINE + 1.24, UP, DZ, -PI / 2, 'sit', 0.49).mark('office.gus', -305.66, UP, 2.0, 2.25);
  // A saucer, exactly on the line, for whatever neither of them will pick up.
  k.at(LINE, UP + T, DZ + 0.68, 0, k => { k.paint({ c: 0xb9c4bb, m: M.stone, vary: 0.02 }).lathe([[0.035, 0], [0.075, 0.016], [0.07, 0.02], [0.03, 0.007], [0.002, 0.007]], 12, 0, 0, 0, { caps: false }); k.anchor('office.key', 0, 0.012, 0); }); k.anchor('office.paper', LINE + 0.15, UP + T + 0.006, DZ + 0.4);
  // One telephone, on an arm that reaches whoever did not want to answer it.
  const at: V3 = [LINE, UP + T, DZ - 0.62]; k.paint(P.iron).box(0.09, 0.02, 0.09, ...at); k.cyl(0.016, 0.36, ...at, 8); const n = 6, reach = 0.72, y0 = UP + T + 0.29; for (let i = 0; i < n; i++) { const a = at[2] + reach * i / n, b = at[2] + reach * (i + 1) / n; for (const s of [-1, 1]) k.paint(s > 0 ? P.steel : P.iron).beam([LINE + s * 0.006, y0 - 0.055 * s, a], [LINE + s * 0.006, y0 + 0.055 * s, b], 0.008, 0.014); }
  k.at(LINE, y0 - 0.075, at[2] + reach + 0.1, -0.22, k => { k.paint(P.iron).box(0.24, 0.012, 0.22); phone(k); k.anchor('office.phone', 0, 0.14, 0); }); k.paint(P.black).sag([LINE + 0.03, y0 - 0.06, at[2] + reach], [LINE, UP + T + 0.02, at[2] + 0.05], 0.1, 0.005, 8, 3);
  // Their first, in balsa. One wing each.
  k.at(LINE, UP + 2.02, 2.75, 0.5, k => { k.roll(0.09); k.paint({ ...Q.ply, vary: 0.02 }); k.tube([[-0.42, 0.03, 0], [-0.2, 0.01, 0], [0.12, 0, 0], [0.24, 0, 0], [0.28, 0, 0]], t => 0.018 + Math.sin(Math.min(1, t * 1.05) * PI * 0.62) * 0.042, 8); for (const [s, c] of [[-1, GUS.wall], [1, LINUS.dado]] as const) k.paint({ ...c, vary: 0 }).box(0.15, 0.014, 0.6, 0.08, 0.075, s * 0.301); k.paint(Q.ply).box(0.08, 0.008, 0.26, -0.4, 0.045, 0).box(0.09, 0.1, 0.008, -0.4, 0.05, 0); for (const s of [-1, 1]) { k.push().move(0.06, -0.14, s * 0.12); k.paint({ ...P.cream }).skin([[[-0.24, 0.03, 0], [-0.24, 0.03, 0], [-0.24, 0.035, 0]], [[-0.02, 0, 0.026], [-0.02, 0.045, 0], [-0.02, 0, -0.026]], [[0.16, 0.0, 0.024], [0.16, 0.045, 0], [0.16, 0, -0.024]], [[0.25, 0.035, 0.002], [0.25, 0.04, 0], [0.25, 0.035, -0.002]]], { flat: true }); k.pop(); k.paint(P.steel); rod(k, [0.12, -0.03, s * 0.03], [0.12, -0.1, s * 0.12], 0.004, 3); rod(k, [-0.06, -0.03, s * 0.03], [-0.04, -0.1, s * 0.12], 0.004, 3); } k.paint(P.timber).push().move(0.292, 0, 0).pitch(0.6).box(0.008, 0.34, 0.03, 0, -0.17, 0).pop(); k.paint(P.rope); rod(k, [0.1, 0.08, -0.35], [0.05, 0.9, -0.05], 0.002, 3); rod(k, [0.1, 0.08, 0.35], [0.05, 0.9, 0.05], 0.002, 3); k.anchor('office.model', 0, 0, 0); });
}
/** Black, heavy, and always slightly warm. Dial toward +Z. */
function phone(k: Kit) {
  k.paint({ ...P.black, c: 0x1c1d20, vary: 0 }).skin([[0.115, 0.1, 0.012], [0.11, 0.092, 0.045], [0.062, 0.05, 0.105]].map(([x, z, y]): V3[] => [[-x, y, z * 0.9], [x, y, z * 0.9], [x, y, -z], [-x, y, -z]]), { flat: true, caps: true });
  k.push().move(0, 0.076, 0.072).pitch(-0.9); k.paint(P.cream); disc(k.push().pitch(PI / 2), 0.04, 0, 0.004, 0, 14); k.pop(); k.paint(P.black); for (let i = 0; i < 9; i++) { const a = -0.5 + i * 0.55; mark2(k, [Math.cos(a) * 0.028 - 0.005, Math.sin(a) * 0.028], [Math.cos(a) * 0.028 + 0.005, Math.sin(a) * 0.028], 0.01, 0.0055); } k.paint(P.steel).torus(0.042, 0.004, 0, 0, 0.003, 12, 3); k.pop();
  k.paint({ ...P.black, c: 0x1c1d20, vary: 0 }); pipe(k, [[-0.085, 0.135, 0], [-0.05, 0.158, 0], [0.05, 0.158, 0], [0.085, 0.135, 0]], 0.014, 6); for (const s of [-1, 1]) k.push().move(s * 0.092, 0.108, 0).roll(s * 0.25).cyl(0.031, 0.034, 0, 0, 0, 9, 0.022).pop(); for (const s of [-1, 1]) k.box(0.02, 0.03, 0.05, s * 0.045, 0.1, 0);
}
/** Whistles, eventually. Spout toward +X. */
function kettle(k: Kit, c: Paint) { k.paint(c).lathe([[0.085, 0], [0.098, 0.03], [0.09, 0.09], [0.05, 0.125], [0.045, 0.13], [0.012, 0.142]], 11, 0, 0, 0, { caps: false }); k.paint(P.black).ball(0.014, 0.014, 0.014, 0, 0.152, 0, 6, 4); k.paint(c); k.tube([[0.08, 0.045, 0], [0.125, 0.075, 0], [0.15, 0.12, 0]], t => 0.02 - t * 0.009, 6, false); k.paint(P.iron); pipe(k, [[-0.075, 0.1, 0], [-0.07, 0.19, 0], [0.05, 0.2, 0], [0.07, 0.115, 0]], 0.007, 4); }

/** The north wall: a window, a cupboard, a kettle and a calendar. Then the line. Then the same again. */
function north(k: Kit) {
  for (const him of [0, 1]) { const [a, b] = PORT[him], x = (a + b) / 2, q = him ? LINUS : GUS; k.at(x, UP, Z0 + 0.24, 0, k => {
    k.paint({ ...q.dado, vary: 0.03 }).box(1.9, 0.78, 0.42, 0, 0.04, 0).box(1.84, 0.04, 0.36); k.paint({ ...q.dado, c: mix(q.dado.c, 0xd8cba9, 0.18), vary: 0.04 }); for (let i = 0; i < 4; i++) k.box(0.44, 0.66, 0.018, -0.69 + i * 0.46, 0.1, 0.215); k.paint(P.brass); for (let i = 0; i < 4; i++) k.ball(0.014, 0.014, 0.014, -0.69 + i * 0.46 + (i % 2 ? -0.17 : 0.17), 0.52, 0.235, 5, 3); k.paint(P.pale).box(1.96, 0.035, 0.46, 0, 0.82, 0); k.solid(1.96, 0.48, 0, 0, 0, 0.9);
    k.push().move(him ? -0.62 : 0.62, 0.855, 0.02).turn(him ? 0.0 : 2.6); kettle(k, him ? Q.bright : { ...Q.copper, c: 0x6a4a39 }); k.pop(); if (!him) k.anchor('office.kettle', 0.62, 0.95, 0.02); if (him) { k.push().move(0.76, 0.855, -0.02); k.paint({ c: 0x8a5a44, m: M.stone }).lathe([[0.045, 0], [0.06, 0.09]], 9); k.paint({ ...P.leaf, wind: 0, c: 0x5d7a52 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.beam([0, 0.08, 0], [Math.cos(a) * 0.03, 0.24 + (i % 2) * 0.05, Math.sin(a) * 0.03], 0.02, 0.012); } k.pop(); for (let i = 0; i < 2; i++) { k.push().move(-0.18 + i * 0.13, 0.855, 0.03); mug(k, P.white); k.pop(); } k.paint({ ...P.paper }).box(0.3, 0.012, 0.21, 0.5, 0.855, 0.02); } else { k.push().move(0.2, 0.855, 0.08).turn(1.1); mug(k, P.mustard); k.pop(); k.push().move(0.02, 0.855, -0.04); jar(k, { c: 0x5a3a22, m: M.ground }, 0.045, 0.12); k.pop(); k.push().move(-0.55, 0.855, 0).turn(0.3); wreck(k); k.pop(); } }); }
  k.push().move(LINE - 0.28, UP + 1.32, Z0 + 0.015); calendar(k, 4, Q.wine); k.pop(); k.push().move(LINE + 0.28, UP + 1.32, Z0 + 0.015); calendar(k, 14, P.teal); k.pop(); for (const s of [-1, 1]) { k.paint(P.brass); rod(k, [LINE + s * 0.28, UP + 1.98, Z0], [LINE + s * 0.28, UP + 2.0, Z0 + 0.1], 0.007, 4); k.push().move(LINE + s * 0.28, UP + 1.9, Z0 + 0.07); hat(k, s < 0 ? Q.brown : { ...P.navy, m: M.cloth }, s > 0); k.pop(); }
  // Plan chest under the west light, and the float that goes with the story about the float.
  k.at(X0 + 0.55, UP, 0.3, PI / 2, k => { k.paint({ ...Q.topOld, c: 0x86613f }).box(1.7, 0.84, 0.86, 0, 0.06, 0).box(1.6, 0.06, 0.76); for (let i = 0; i < 7; i++) { const p = i === 4 ? 0.12 : 0; k.paint({ ...Q.topOld, c: 0x94704a, vary: 0.08 }).box(1.6, 0.1, 0.02 + p, 0, 0.1 + i * 0.112, 0.43 + p / 2); k.paint(P.brass); for (const s of [-0.5, 0.5]) k.box(0.13, 0.022, 0.02, s, 0.14 + i * 0.112, 0.455 + p); } k.paint(Q.topOld).box(1.78, 0.035, 0.92, 0, 0.9, 0); k.push().move(0.1, 0.94, 0.05).turn(0.1); k.paint({ c: 0x9db4b8, m: M.paper }).box(0.95, 0.004, 0.62); k.push().move(0, 0.006, 0.05).pitch(-PI / 2); k.paint({ c: 0xe9efe9, m: M.paper, vary: 0 }); for (const [p, q] of [[[-0.38, 0], [0.38, 0]], [[-0.3, 0.12], [0.34, 0.14]], [[-0.3, 0.12], [-0.38, 0]], [[0.34, 0.14], [0.38, 0]], [[0.0, 0.12], [0.02, 0.28]], [[-0.24, 0.26], [0.28, 0.29]], [[-0.2, -0.12], [0.3, -0.12]]] as [V2, V2][]) mark2(k, p, q, 0.008, 0.001); k.pop().pop(); for (const [x, z, a] of [[-0.6, 0.1, 0.4], [-0.68, -0.15, 0.1]] as const) k.push().move(x, 0.97, z).turn(a).roll(PI / 2).paint({ ...P.paper, vary: 0.08 }).cyl(0.035, 0.7, 0, -0.35, 0, 8).pop(); k.solid(1.78, 0.92, 0, 0, 0, 1.0); });
  // Rolled up, all of it, and he can put his hand on any one. Eventually.
  k.at(X0 + 0.36, UP, -1.42, PI / 2, k => { k.paint({ ...Q.boardDark, vary: 0.05 }); for (const s of [-1, 1]) k.box(0.5, 0.56, 0.02, 0, 0, s * 0.2).box(0.02, 0.56, 0.4, s * 0.24, 0, 0); for (let i = 0; i < 9; i++) { const x = -0.16 + (i % 3) * 0.16, z = -0.12 + Math.floor(i / 3) * 0.12; k.paint({ c: [0xe4dac0, 0xb7c4c2, 0xd8c08c][Math.floor(hash(i, 5) * 3)], m: M.paper, vary: 0.05 }); k.push().move(x, 0.08, z).pitch((hash(i, 8) - 0.6) * 0.24).roll((hash(i, 9) - 0.5) * 0.24).cyl(0.036, 0.66 + hash(i, 3) * 0.42, 0, 0, 0, 6).pop(); } k.solid(0.52, 0.44, 0, 0, 0, 0.9); });
}
/** A carburettor he is going to see to. */
function wreck(k: Kit) { k.paint(P.alloy).box(0.09, 0.07, 0.08, 0, 0.012, 0).cyl(0.035, 0.05, 0.02, 0.08, 0, 9); k.paint(P.brass).cyl(0.02, 0.03, -0.07, 0.02, 0.03, 7).push().move(0.05, 0.05, 0.02).roll(-PI / 2).cyl(0.012, 0.05, 0, 0, 0, 6).pop(); k.paint(Q.rag).quad([-0.12, 0.004, 0.09], [0.12, 0.006, 0.1], [0.13, 0.006, -0.09], [-0.11, 0.004, -0.08]); }

/** The south wall: coats, plans, the photograph, accounts, and the machine that does hands. */
function south(k: Kit) {
  const Z = Z1 - 0.07;
  k.at(-309.75, UP, Z, PI, k => { // the far corner, and everybody's coat
    k.paint(Q.topOld).box(2.9, 0.13, 0.03, 0, 1.62, 0.015); k.paint(P.iron); for (let i = 0; i < 7; i++) rod(k, [-1.23 + i * 0.41, 1.67, 0.02], [-1.23 + i * 0.41, 1.7, 0.12], 0.007, 3);
    const c: Paint[] = [Q.brown, P.tarp, Q.ochre, Q.denim, { ...Q.blue, c: 0x34424f }, Q.brown, Q.sageCloth]; for (let i = 0; i < 7; i++) { k.push().move(-1.23 + i * 0.41, 1.67, 0.06 + (i % 2) * 0.09).turn((hash(i) - 0.5) * 0.3); coat(k, { ...c[i], vary: 0.05 }, 1.02 + hash(i, 4) * 0.28, 0.25); k.pop(); }
    // Folded wing cloth, a sack, somebody's jersey. Whoever sleeps here has thought about it.
    k.paint({ ...Q.linen, c: 0xb9ab8a }).soft(1.95, 0.09, 0.66, 0.05, 0.0, 0.42, 0.04); k.paint({ ...Q.sheet, c: 0x9d957e }).soft(1.85, 0.06, 0.62, 0.02, 0.085, 0.42, 0.03); k.paint({ c: 0x6b7f86, m: M.cloth, vary: 0.05 }).soft(0.42, 0.12, 0.34, 0.86, 0.13, 0.4, 0.05); k.paint({ c: 0x7a4f3a, m: M.cloth }).skin([[[-0.95, 0.13, 0.78], [-0.95, 0.19, 0.62], [-0.95, 0.17, 0.3]], [[-0.5, 0.1, 0.82], [-0.5, 0.2, 0.6], [-0.5, 0.18, 0.26]], [[-0.02, 0.14, 0.76], [0.0, 0.2, 0.55], [-0.04, 0.17, 0.32]]].map(r => [...r].reverse()) as V3[][], { closed: false });
    k.push().move(1.28, 0, 0.62); k.paint(P.timber).box(0.26, 0.24, 0.26); k.push().move(0.03, 0.24, 0); k.paint(P.mustard).cyl(0.032, 0.11, -0.05, 0, 0, 8).cyl(0.04, 0.035, -0.05, 0.11, 0, 8); k.pop().pop(); });
  k.mark('office.coats', -309.8, UP, Z - 0.42, PI / 2, 'lie', 0.16).solid(2.9, 0.5, -309.75, Z - 0.3, UP, 0.4);
  // Both of them, and the first one, the day it flew. Hung on the line by somebody else.
  k.at(LINE, UP + 1.42, Z, PI, k => { k.paint({ c: 0xe0cfa0, m: M.wood, vary: 0 }).quad([-0.36, -0.03, 0.003], [0.36, -0.03, 0.003], [0.36, 0.53, 0.003], [-0.36, 0.53, 0.003]); k.move(0, 0.25, 0.012).roll(-0.075); const W = 0.62, Hh = 0.44; k.paint(P.timber).box(W + 0.07, 0.04, 0.03, 0, Hh / 2, 0.012).box(W + 0.07, 0.04, 0.03, 0, -Hh / 2 - 0.04, 0.012); for (const s of [-1, 1]) k.box(0.04, Hh, 0.03, s * (W / 2 + 0.015), -Hh / 2, 0.012, { top: true, bottom: true });
    const c = (h: number): Paint => ({ c: h, m: M.paper, vary: 0 }); k.paint(c(0xd9c9a4)).quad([-W / 2, -Hh / 2, 0], [W / 2, -Hh / 2, 0], [W / 2, Hh / 2, 0], [-W / 2, Hh / 2, 0]); k.paint(c(0xa8936c)).quad([-W / 2, -Hh / 2, 0.001], [W / 2, -Hh / 2, 0.001], [W / 2, -0.06, 0.001], [-W / 2, -0.04, 0.001]); k.paint(c(0x7f6c4c)); plate(k, [[-W / 2, -0.04], [-0.05, -0.05], [W / 2, -0.06], [W / 2, -0.02], [0.1, 0.0], [-0.12, -0.02], [-W / 2, 0.01]], 0.002);
    k.paint(c(0x5a4a34)); plate(k, [[-0.26, 0.0], [0.08, -0.03], [0.14, 0.02], [0.1, 0.07], [-0.24, 0.05]], 0.003); plate(k, [[-0.28, 0.03], [-0.22, 0.03], [-0.25, 0.12], [-0.3, 0.12]], 0.003); mark2(k, [-0.16, 0.095], [0.13, 0.1], 0.02, 0.0035); mark2(k, [-0.12, -0.06], [0.14, -0.07], 0.024, 0.0035); mark2(k, [-0.06, 0.0], [-0.04, -0.06], 0.01, 0.0035); mark2(k, [0.06, 0.0], [0.07, -0.06], 0.01, 0.0035);
    for (const [x, l, s] of [[0.19, 0.0, 1], [0.245, -0.012, 0.94]] as const) { k.paint(c(x < 0.2 ? 0x3d3022 : 0x4a3b2a)); plate(k, [[x - 0.012, -0.19], [x + 0.014, -0.19], [x + 0.024, -0.02 + l], [x + 0.016, 0.02 + l], [x - 0.016, 0.02 + l], [x - 0.024, -0.02 + l]], 0.004); k.paint(c(0xc9ab7e)); plate(k, Array.from({ length: 8 }, (_, i): V2 => [x + Math.cos(i * 0.785) * 0.015 * s, 0.04 + l + Math.sin(i * 0.785) * 0.018 * s]), 0.0042); } k.paint(c(0x3d3022)); mark2(k, [0.175, 0.0], [0.255, -0.008], 0.016, 0.0045);
    k.paint({ c: 0xb9c6c0, m: M.glass }); plate(k, [[0.02, Hh / 2], [0.1, Hh / 2], [-0.14, -Hh / 2], [-0.2, -Hh / 2]], 0.0055); k.anchor('office.photo', 0, 0, 0.03); });
  // Every year he has been right.
  k.at(-304.32, UP, Z - 0.17, PI, k => { shelves(k, 1.0, 1.72, 0.3, 5, { ...LINUS.dado, vary: 0.02 }, (i, r) => { const c = [0x35524f, 0x3f5a62, 0x5a5146, 0x6a3f36, 0x4d5a3e][r]; k.paint({ c, m: M.cloth, vary: 0.05 }); if (i % 10 === 0) k.box(0.92, 0.27, 0.22, 0.42, 0, 0, { bottom: true }); k.paint({ c: mix(c, 0x14120f, 0.55), m: M.cloth, vary: 0 }).quad([0.04, 0, 0.1112], [0.047, 0, 0.1112], [0.047, 0.268, 0.1112], [0.04, 0.268, 0.1112]); k.paint(P.cream).quad([-0.028, 0.17, 0.1115], [0.028, 0.17, 0.1115], [0.028, 0.21, 0.1115], [-0.028, 0.21, 0.1115]); }, 10); k.solid(1.0, 0.32, 0, 0, 0, 1.8); k.push().move(-0.2, 1.72, 0); k.paint(Q.boardDark).box(0.36, 0.24, 0.26).pop(); });
  copier(k, Z);
}
/** Carved by somebody waiting for a call to come through. */
function gull(k: Kit) { k.paint({ c: 0xdcd8cb, m: M.wood, vary: 0 }); k.tube([[-0.13, 0.225, 0], [-0.04, 0.235, 0], [0.06, 0.25, 0], [0.11, 0.255, 0]], t => 0.008 + Math.sin(t * PI) * 0.026, 6); for (const s of [-1, 1]) k.sheet([0.05, 0.25, s * 0.02], [-0.02, 0.33, s * 0.14], [-0.1, 0.3, s * 0.26], [-0.04, 0.245, s * 0.02]); k.paint(P.mustard).beam([0.11, 0.255, 0], [0.145, 0.248, 0], 0.01, 0.01); }
/** Heavier than it looks, warm on top, and it will copy whatever is put on it. */
function copier(k: Kit, Z: number) {
  k.at(-302.95, UP, Z - 0.36, PI, k => {
    const body: Paint = { c: 0xc9c0a8, m: M.paint, vary: 0.02 }, trim: Paint = { c: 0x6a5747, m: M.paint, vary: 0.02 }; k.paint(trim).box(1.16, 0.12, 0.62); k.paint(body).box(1.2, 0.62, 0.66, 0, 0.12, 0); k.paint(trim).box(1.2, 0.1, 0.67, 0, 0.7, 0); k.paint(body).box(1.24, 0.14, 0.7, 0, 0.8, 0);
    k.paint({ ...body, c: 0xb7ad94 }); for (const [x, w] of [[-0.3, 0.52], [0.3, 0.5]] as const) k.box(w, 0.5, 0.012, x, 0.17, 0.331); k.paint(trim).box(0.16, 0.02, 0.02, -0.3, 0.6, 0.342).box(0.16, 0.02, 0.02, 0.3, 0.6, 0.342);
    // Glass, and a lid with a dent the size of an elbow.
    k.paint({ c: 0x4d6a66, m: M.glass }).quad([-0.5, 0.942, 0.26], [0.16, 0.942, 0.26], [0.16, 0.942, -0.24], [-0.5, 0.942, -0.24]); k.push().move(0, 0.95, -0.27).pitch(-0.3); k.paint(trim).box(0.74, 0.035, 0.58, -0.17, 0, 0.28); k.paint({ c: 0xe6e2d4, m: M.paint }).quad([-0.5, -0.002, 0.02], [0.16, -0.002, 0.02], [0.16, -0.002, 0.54], [-0.5, -0.002, 0.54]); k.pop(); k.anchor('office.copier', -0.17, 0.96, 0.06);
    k.push().move(0.4, 0.94, 0.12); k.paint({ c: 0x35312c, m: 0 }).box(0.34, 0.03, 0.36, 0, 0, 0.0); k.paint({ c: 0x5fb07a, m: M.lamp, glow: 0.55 }).box(0.06, 0.012, 0.04, 0.09, 0.03, 0.1); k.paint(P.cream); for (let i = 0; i < 3; i++) k.box(0.035, 0.01, 0.03, -0.11 + i * 0.05, 0.03, 0.1); k.pop();
    k.paint(trim).push().move(-0.62, 0.62, 0.0).roll(0.24).box(0.42, 0.012, 0.36, -0.2, 0, 0).pop(); k.push().move(-0.8, 0.6, 0).roll(0.24); papers(k, 4); k.pop(); k.solid(1.7, 0.72, -0.22, 0, 0, 1.0);
    // The cat found out it was warm. Somebody else found the button.
    k.push().move(-0.1, 1.42, -0.27).roll(0.04); k.paint(P.paper).box(0.24, 0.32, 0.003); const ink: Paint = { c: 0x2c2b2d, m: M.paper, vary: 0 }; dip(k.paint({ ...ink, c: 0x6f6c68 })); plate(k, [[-0.09, 0.03], [0.09, 0.04], [0.1, 0.17], [0.05, 0.25], [-0.05, 0.25], [-0.1, 0.16]], 0.004); k.paint(ink); plate(k, [[-0.055, 0.12], [0.055, 0.12], [0.065, 0.2], [0.05, 0.225], [-0.05, 0.225], [-0.065, 0.2]], 0.0045); plate(k, [[-0.06, 0.2], [-0.025, 0.222], [-0.055, 0.265]], 0.005); plate(k, [[0.025, 0.222], [0.06, 0.2], [0.055, 0.265]], 0.005); k.paint({ c: 0xe8e2d2, m: M.paper, vary: 0 }); plate(k, [[-0.035, 0.18], [-0.015, 0.176], [-0.022, 0.192]], 0.0055); plate(k, [[0.015, 0.176], [0.035, 0.18], [0.022, 0.192]], 0.0055); for (const s of [-1, 1]) for (const d of [0, 0.014]) mark2(k, [s * 0.03, 0.155 - d], [s * 0.09, 0.162 - d * 2], 0.0025, 0.0056); k.pop(); });
  k.mark('office.copier', -302.95, UP, Z - 1.18, 0);
}

/** Under the long window: money, a lamp, and the place where one stands to look. */
function edges(k: Kit, open: boolean) {
  k.at(X1 - 0.36, UP, 4.62, -PI / 2, k => { // cabinet with the till on it. Faces into the room.
    k.paint({ ...LINUS.dado, c: 0x5a7068, vary: 0.03 }).box(2.5, 0.8, 0.42, 0, 0.03, 0); k.paint({ ...LINUS.dado, c: 0x6a8076 }); for (let i = 0; i < 3; i++) k.box(0.76, 0.68, 0.015, -0.82 + i * 0.82, 0.09, 0.215); k.paint(P.brass); for (let i = 0; i < 3; i++) k.box(0.03, 0.1, 0.02, -0.52 + i * 0.82, 0.42, 0.23); k.paint(P.pale).box(2.56, 0.035, 0.48, 0, 0.83, 0); k.solid(2.56, 0.5, 0, 0, 0, 0.9);
    // Friday lives in here.
    k.push().move(0.45, 0.866, 0.0); k.paint({ c: 0x7a5a34, m: M.brass, vary: 0.02 }); k.box(0.44, 0.13, 0.38); k.skin([[[-0.2, 0.13, 0.17], [0.2, 0.13, 0.17], [0.2, 0.13, -0.18], [-0.2, 0.13, -0.18]], [[-0.2, 0.22, 0.12], [0.2, 0.22, 0.12], [0.2, 0.22, -0.18], [-0.2, 0.22, -0.18]], [[-0.19, 0.36, 0.0], [0.19, 0.36, 0.0], [0.19, 0.36, -0.18], [-0.19, 0.36, -0.18]], [[-0.17, 0.44, -0.04], [0.17, 0.44, -0.04], [0.17, 0.44, -0.16], [-0.17, 0.44, -0.16]]] as V3[][], { flat: true, caps: true }); k.paint(P.brass).box(0.36, 0.09, 0.012, 0, 0.02, 0.192).box(0.12, 0.02, 0.03, 0, 0.055, 0.2); k.push().move(0, 0.225, 0.118).pitch(-0.7); for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) k.paint(j === 5 ? { c: 0x7a4a3c, m: 0 } : P.cream).box(0.026, 0.022, 0.014, -0.14 + j * 0.056, 0.011 + i * 0.042, 0.008, { bottom: true }); k.pop(); k.paint({ c: 0x26302c, m: M.glass }).quad([-0.13, 0.375, -0.004], [0.13, 0.375, -0.004], [0.13, 0.425, -0.03], [-0.13, 0.425, -0.03]); k.paint(P.iron); rod(k, [0.225, 0.12, 0], [0.25, 0.26, 0.05], 0.008, 5); k.paint(P.timber).ball(0.02, 0.02, 0.02, 0.252, 0.27, 0.053, 6, 4); k.anchor('office.till', 0, 0.2, 0.2); k.pop();
    k.push().move(-0.25, 0.866, 0.02); k.paint(Q.ply).box(0.5, 0.03, 0.2); for (let i = 0; i < 7; i++) k.paint({ c: i === 5 ? 0xb98d4c : 0xcdb98f, m: M.paper, vary: 0.05 }).push().move(-0.2 + i * 0.066, 0.03, 0).roll((hash(i) - 0.5) * 0.2).box(0.018, 0.1, 0.16, 0, 0, 0, { bottom: true }).pop(); k.pop(); k.push().move(-0.9, 0.866, 0.04).turn(0.2); coil(k, 0.12, 0.012, 2, P.rope); k.pop(); });
  // The lamp in the window. On, it can be seen from the kitchen roof and, in clear weather, from a bed.
  k.at(X1 - 0.17, SILL + 0.01, 2.62, -PI / 2, k => { deskLamp(k, { ...P.mustard, m: M.metal }, open, { r: 7, p: 1.5, name: 'officeLamp' }); k.anchor('office.lamp', 0.13, 0.4, 0.06); });
  k.mark('office.window', X1 - 0.68, UP, 1.55, PI / 2).mark('office.top', -308.9, UP, -1.5, 0.45).mark('office.copy', -302.95, UP, Z1 - 1.08, 0);
  // A step nobody has ever stood on to change the bulb.
  k.at(-303.2, UP, -1.2 + 0.0, 0.3, k => { chair(k, P.sage); k.solid(0.42, 0.42, 0, 0, 0, 0.8); });
}

/** Sixteen treads, hollow in the middle. You learn to use the edges. */
export function flight(k: Kit, a: V3, b: V3, w: number, n: number, c: Paint = Q.boardDark) { // from the foot to the head, along local x
  const dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n, s = Math.sign(dx); for (let i = 1; i <= n; i++) { const x = a[0] + dx * (i - 0.5), y = a[1] + dy * i; k.paint({ ...c, vary: 0.09 }).box(Math.abs(dx) + 0.03, 0.04, w - 0.08, x, y - 0.04, a[2]); k.paint({ ...tint(c, 0xc9b48c, 0.4), vary: 0.04 }).quad([x - 0.13, y + 0.002, a[2] + 0.2 + hash(i) * 0.05], [x + 0.13, y + 0.002, a[2] + 0.22], [x + 0.13, y + 0.002, a[2] - 0.22 - hash(i, 3) * 0.05], [x - 0.13, y + 0.002, a[2] - 0.2]); }
  k.paint(P.timber); for (const e of [-1, 1]) k.beam([a[0] - s * 0.1, a[1] + 0.06, a[2] + e * w / 2], [b[0], b[1] - 0.02, b[2] + e * w / 2], 0.05, 0.27); const l = Math.abs(b[0] - a[0]), mx = (a[0] + b[0]) / 2; if (s < 0) k.floor(l, w, mx, b[1], a[2], a[1]); else k.floor(l, w, mx, a[1], a[2], b[1]);
}
/** Gas pipe, painted by whoever had paint. */
export function rail(k: Kit, a: V3, b: V3, opt: { h?: number; every?: number; toe?: boolean; first?: boolean; last?: boolean; c?: Paint } = {}) {
  const h = opt.h ?? 1.02, d = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(d / (opt.every ?? 1.9))), at = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t]; k.paint(opt.c ?? Q.enamel);
  for (let i = opt.first === false ? 1 : 0; i <= (opt.last === false ? n - 1 : n); i++) rod(k, at(i / n, -0.12), at(i / n, h), 0.019, 5); rod(k, at(0, h), at(1, h), 0.022, 6); rod(k, at(0, h * 0.52), at(1, h * 0.52), 0.016, 5); if (opt.toe) k.paint(P.timber).beam(at(0, 0.06), at(1, 0.06), 0.025, 0.13);
}
function stair(k: Kit) {
  const z = (STAIR.z0 + STAIR.z1) / 2, w = STAIR.z1 - STAIR.z0, land = { x0: -310.4, x1: STAIR.x0, z0: CATWALK.z1, z1: Z0 - 0.1 }; k.ground(Y, 0.8, 0.6);
  flight(k, [STAIR.x1, Y, z], [STAIR.x0, UP, z], w, 16, Q.boardDark); for (const s of [0, 1]) if (!s) rail(k, [STAIR.x1 - 0.05, Y, STAIR.z0], [STAIR.x0, UP, STAIR.z0], { every: 1.6 }); k.paint(Q.enamel); rod(k, [STAIR.x1 - 0.3, Y + 1.15, STAIR.z1 + 0.06], [STAIR.x0 + 0.1, UP + 0.92, STAIR.z1 + 0.06], 0.02, 6);
  const run = STAIR.x1 - STAIR.x0; for (let i = 1; i < 8; i++) k.solid(run / 8, w, STAIR.x1 - run * (i + 0.5) / 8, z, Y, 3.5 * i / 8 + 0.1);
  // The landing. Everyone has stopped here at least once and gone back down.
  k.paint(Q.boardDark).boards(land.x1 - land.x0, land.z1 - land.z0, (land.x0 + land.x1) / 2, UP, (land.z0 + land.z1) / 2, { board: 0.23, thick: 0.045, along: 'x' }); k.floor(land.x1 - land.x0 + 0.02, land.z1 - land.z0 + 0.1, (land.x0 + land.x1) / 2, UP, (land.z0 + land.z1) / 2);
  k.paint(P.timber); for (const x of [land.x0 + 0.1, -308.4, land.x1 - 0.06]) k.beam([x, UP - 0.13, land.z0], [x, UP - 0.13, Z0 - 0.1], 0.09, 0.17); k.box(land.x1 - land.x0, 0.2, 0.12, (land.x0 + land.x1) / 2, UP - 0.25, land.z0 + 0.06); for (const x of [land.x0 + 0.1, land.x1 - 0.08]) { k.box(0.15, UP - Y - 0.25, 0.15, x, Y, land.z0 + 0.08, { bottom: true, top: true }); k.beam([x, UP - 1.0, land.z0 + 0.08], [x + (x < -308 ? 0.75 : -0.75), UP - 0.2, land.z0 + 0.08], 0.09, 0.1); k.solid(0.2, 0.2, x, land.z0 + 0.08, Y, 3.2); }
  rail(k, [land.x0 + 0.02, UP, land.z1], [land.x0 + 0.02, UP, land.z0]); rail(k, [land.x0 + 0.02, UP, land.z0], [CATWALK.x0, UP, land.z0], { first: false }); rail(k, [CATWALK.x1, UP, land.z0], [land.x1, UP, land.z0]); rail(k, [land.x1, UP, land.z0], [land.x1, UP, STAIR.z0], { first: false }); k.solid(land.x1 - CATWALK.x1, 0.08, (land.x1 + CATWALK.x1) / 2, land.z0, UP, 1.1).solid(0.08, STAIR.z0 - land.z0, land.x1, (land.z0 + STAIR.z0) / 2, UP, 1.1).solid(0.08, 2.0, land.x0, (land.z0 + land.z1) / 2, UP, 1.1);
  k.mark('stairs.foot', STAIR.x1 + 0.72, Y, z, -PI / 2).mark('office.stairs', STAIR.x0 - 0.62, UP, z, PI / 2);
  // For the boots of anyone coming up, and for the opinion of anyone going down.
  k.at(-309.95, UP, Z0 - 0.42, 0, k => { k.paint(Q.brown).box(0.5, 0.03, 0.34, 1.05, 0, 0.0); k.push().move(0.0, 0, -0.1).roll(0.0); broom(k, -0.06); k.pop(); });
}

/** Along the west wall at the height of a wing. From here every bay is a drawing of itself. */
export function catwalk(o?: Options): Mesh {
  const k = new Kit(8117), { x0, x1, z0, z1 } = CATWALK, w = x1 - x0, xm = (x0 + x1) / 2, n = 6, d = (z1 - z0) / n; k.ground(Y, 0.8, 0.6);
  for (let i = 0; i < n; i++) k.paint(Q.boardDark).boards(w - 0.06, d, xm, UP, z0 + d * (i + 0.5), { board: 0.25, gap: 0.022, thick: 0.045, along: 'z', wobble: 0.004 }); k.floor(w, z1 - z0 + 0.1, xm, UP, (z0 + z1) / 2 + 0.05); k.zone('catwalk', w + 0.6, 3, z1 - z0, xm, UP - 0.1, (z0 + z1) / 2, 0.42, 'iron');
  k.paint(P.timber); for (const x of [x0 + 0.08, x1 - 0.08]) k.beam([x, UP - 0.12, z0], [x, UP - 0.12, z1], 0.09, 0.15);
  // Each bearer is let into a wall post, propped from below and hung from the roof.
  for (const z of [-25.5, -21, -17, -13, -9, -5]) { k.paint(Q.beam).beam([H.x0 + 0.3, UP - 0.28, z], [x1 + 0.06, UP - 0.28, z], 0.15, 0.18).beam([H.x0 + 0.42, UP - 1.9, z], [x0 + 0.5, UP - 0.36, z], 0.12, 0.13); k.paint(P.iron); rod(k, [x1 + 0.03, UP - 0.36, z], [-308.0, 8.24, z], 0.016, 5); k.box(0.1, 0.03, 0.14, x1 + 0.03, UP - 0.4, z); }
  rail(k, [x1, UP, z0], [x1, UP, z1], { every: 1.92, toe: true, last: false }); rail(k, [x0, UP, z0], [x0, UP, z1], { every: 1.92, toe: true, last: false }); for (const x of [x0, x1]) k.solid(0.08, z1 - z0, x, (z0 + z1) / 2, UP, 1.1);
  // Down into Bay Four, and up out of it.
  k.at(LADDER.x, 0, 0, PI / 2, k => { flight(k, [-LADDER.z0, Y, 0], [-LADDER.z1, UP, 0], LADDER.w, 16, Q.topOld); for (const s of [-1, 1]) rail(k, [-LADDER.z0 - 0.05, Y, s * LADDER.w / 2], [-LADDER.z1, UP, s * LADDER.w / 2], { every: 1.6 }); const run = LADDER.z1 - LADDER.z0; for (let i = 1; i < 8; i++) k.solid(run / 8, LADDER.w, -LADDER.z0 - run * (i + 0.5) / 8, 0, Y, 3.5 * i / 8 + 0.1); });
  for (const [a, b] of [[x0, LADDER.x - LADDER.w / 2], [LADDER.x + LADDER.w / 2, x1]]) { rail(k, [a, UP, z0], [b, UP, z0], { first: false, last: false }); k.solid(b - a, 0.08, (a + b) / 2, z0, UP, 1.1); }
  k.mark('catwalk.mid', -308.62, UP, -16, PI / 2).mark('catwalk.end', -308.62, UP, -26.5, PI / 2);
  // Tea goes down on a string and the mugs mostly come back.
  k.at(x1, UP, -11.6, 0, k => { k.paint(Q.beam).beam([-0.1, 1.06, 0], [0.62, 1.42, 0], 0.07, 0.08).beam([0, 0.6, 0], [0.3, 1.24, 0], 0.05, 0.05); k.paint(P.iron).push().move(0.56, 1.28, 0).torus(0.07, 0.016, 0, 0, 0, 10, 4).pop(); k.paint(P.rope); rod(k, [0.63, 1.28, 0], [0.63, -1.9, 0], 0.006, 4); k.sag([0.49, 1.28, 0], [0.03, 0.9, 0.12], 0.16, 0.006, 5, 3); k.push().move(0.02, 0.9, 0.12).pitch(PI / 2); k.paint(P.rope).torus(0.09, 0.012, 0, 0, 0, 9, 4).pop(); k.push().move(0.63, -2.27, 0); bucket(k, { ...P.sky, m: M.metal }); k.paint(P.brass).cyl(0.05, 0.26, 0.02, 0.05, 0.02, 9); k.pop(); k.anchor('catwalk.bucket', 0.63, -2.0, 0); });
  // Somebody's seat, turned to face Bay Four. It has been there longer than the reason.
  k.at(-309.45, UP, -23.2, PI / 2 - 0.5, k => { chair(k, Q.topOld); k.paint({ ...P.teal, m: M.cloth }).soft(0.38, 0.05, 0.36, 0, 0.45, 0, 0.022); k.solid(0.42, 0.42, 0, 0, 0, 0.8); }); k.at(-309.6, UP, -23.75, 0, k => { tin(k, 0.05, 0.1, P.brass, true); });
  k.at(-309.62, UP, -14.4, 0.2, k => { for (const [x, z, c] of [[0, 0, P.sage], [0.02, 0.24, P.cream], [0.01, 0.46, P.mustard]] as const) { k.push().move(x, 0, z); tin(k, 0.09, 0.19, c); k.pop(); } k.solid(0.3, 0.7, 0, 0.2, 0, 0.3); });
  k.at(x0 + 0.03, UP + 0.55, -18.9, PI / 2, k => { coil(k.push().pitch(PI / 2), 0.2, 0.02, 3, P.rope); k.pop(); }); for (const z of [-7.4, -20.1]) { k.at(x0 + 0.1, UP + 0.3, z, 0, k => { bucket(k, { c: 0x74453b, m: M.metal }); }); }
  const open = working(o, 0); k.openSky(1); for (const z of [-20.2, -8.6]) { k.paint(P.iron); pipe(k, [[H.x0 + 0.3, UP + 2.2, z], [H.x0 + 0.9, UP + 2.35, z], [x0 + 0.1, UP + 2.3, z], [x0 + 0.2, UP + 2.2, z]], 0.014, 5); k.push().move(x0 + 0.21, UP + 2.08, z); k.paint(Q.enamel).lathe([[0.16, 0], [0.1, 0.06], [0.03, 0.12]], 11, 0, 0, 0, { caps: false }); k.paint(open ? { ...Q.enamelIn, glow: 0.35 } : Q.enamelIn).lathe([[0.03, 0.115], [0.095, 0.057], [0.156, 0]], 11, 0, 0, 0, { caps: false }); k.paint(open ? P.lamp : P.cream).ball(0.038, 0.045, 0.038, 0, 0.02, 0, 7, 5); k.pop(); if (open) k.light(x0 + 0.21, UP + 2.0, z, { r: 7, p: 1.1, name: 'catwalk' }); }
  return settle(k.build(), { eyes: ROOM_EYES, fills: [...hallFills(o), ...(open ? [{ at: [x0 + 0.3, UP + 2, -20.2] as V3, p: 0.9, r: 6 }, { at: [x0 + 0.3, UP + 2, -8.6] as V3, p: 0.9, r: 6 }] : [])], dim: hallShade });
}
