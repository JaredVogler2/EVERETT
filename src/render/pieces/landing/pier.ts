// The town pier. The yard's was built by the same hands thirty years later, with
// better timber and fewer opinions. This one has been mended every winter since.
import { Kit, type Mesh, type Paint, type V3 } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';
import { P } from '../palette.ts';
import { bucket, coil, crate, finish, gooseneck, HALF, note, tint } from './bits.ts';
import { flat, ramp } from './plan.ts';

const D = LAND.townPier, Y = LAND.pierDeck, W = D.z, BERTH = LAND.berthEast, L = LAND.launchEast;
/** Low stage on the north side, where the launch puts people off. */
export const STAGE = { x0: 190.4, x1: 199.1, z0: -4.38, z1: -2.72, y: 0.72, top: 201.6 };
const GREY: Paint = tint(P.pier, 0x776a5d, { vary: 0.16 }), NEW: Paint = tint(P.pale, 0xa58c69, { vary: 0.08 });

function pile(k: Kit, x: number, z: number, top: number, r = 0.15, lean = (k.rand() - 0.5) * 0.07, cap = false) {
  const tilt = (k.rand() - 0.5) * 0.04, ring = (y: number, q: number): V3[] => Array.from({ length: 8 }, (_, i) => { const a = -i / 8 * Math.PI * 2; return [x + lean * (y - top) + q * Math.cos(a), y, z + tilt * (y - top) + q * Math.sin(a)]; }), wet = 0.4 + k.rand() * 0.2;
  k.paint(P.slime).skin([ring(-2.3, r * 1.2), ring(wet, r * 1.06)]); k.paint(P.pile).skin([ring(wet, r), ring(top, r * 0.95)]).fan(ring(top, r * 0.95));
  if (cap) k.paint(P.white).skin([ring(top - 0.07, r * 1.02), ring(top + 0.03, r * 0.9), ring(top + 0.055, r * 0.45)], { caps: true });
}

export function townPier(): Mesh {
  const k = new Kit(3307), { x0, x1 } = D, land = 214.65;
  // Deck. Boards from five different decades; some let in as two halves.
  for (let x = x0; x < land - 0.05;) {
    const w = 0.17 + k.rand() * 0.055, fresh = (x > 192.6 && x < 194.9) || (x > 207.1 && x < 208.2), p = fresh ? NEW : k.rand() > 0.9 ? tint(P.deck, 0x8e7b65) : GREY, dy = (k.rand() - 0.5) * (fresh ? 0.006 : 0.022), over = k.rand() * 0.07;
    k.paint(p); if (k.rand() > 0.84) { const m = (k.rand() - 0.5) * 2.6; k.box(w - 0.014, 0.05, m + W + over, x + w / 2, Y - 0.05 + dy, (m - W - over) / 2, { bottom: true }); k.paint(k.rand() > 0.5 ? p : NEW).box(w - 0.014, 0.05, W - m - 0.012, x + w / 2, Y - 0.05 + dy * 0.3, (m + W) / 2 + 0.006, { bottom: true }); }
    else k.box(w - 0.014, 0.05, W * 2 + over * 2, x + w / 2, Y - 0.05 + dy, 0, { bottom: true });
    x += w;
  }
  // Up the last hand's breadth to the quay.
  k.push().move(land, Y, 0).roll(Math.atan2(0.2, 1.42)); for (let i = 0; i < 7; i++) k.paint(i === 2 ? NEW : GREY).box(0.19, 0.05, W * 2 + 0.04, 0.1 + i * 0.204, -0.05, 0, { bottom: true }); k.pop();
  // Mends: a run of short boards nailed across, and an iron plate with one corner up.
  k.at(204.9, Y + 0.012, 0.95, 0.02, k => { for (let i = 0; i < 5; i++) k.paint(i % 2 ? NEW : tint(NEW, 0x96805f)).box(1.75 + k.rand() * 0.12, 0.028, 0.16, 0, 0, -0.36 + i * 0.178, { bottom: true }); k.paint(P.iron); for (const a of [-0.78, 0.78]) for (let i = 0; i < 5; i++) k.box(0.014, 0.004, 0.014, a, 0.028, -0.36 + i * 0.178, { bottom: true }); });
  k.at(210.4, Y + 0.014, -0.75, 0.06, k => { k.paint({ c: 0x5e6264, m: P.steel.m, vary: 0.02 }).quad([-0.52, 0, 0.4], [0.52, 0, 0.4], [0.52, 0.0, -0.4], [-0.52, 0, -0.4]).tri([0.52, 0, 0.4], [0.52, 0.045, 0.1], [0.2, 0.0, 0.4]); k.paint(P.rust); for (const [a, b] of [[-0.46, 0.34], [-0.46, -0.34], [0.46, -0.34]]) k.cyl(0.022, 0.012, a, 0, b, 6); });
  // Under it all.
  k.paint(P.timber); for (const z of [-W + 0.25, -0.8, 0.8, W - 0.25]) k.beam([x0 + 0.05, Y - 0.17, z], [214.4, Y - 0.17, z], 0.16, 0.24);
  const xs = [189, 192.9, 196.6, 201.1, 205.3, 209.2, 212.9];
  for (const [i, x] of xs.entries()) {
    for (const s of [-1, 1]) { const tall = s > 0 && (i === 0 || i === 2 || i === 4 || i === 6); pile(k, x, s * (W - 0.12) + (tall ? 0.24 : 0), tall ? Y + 0.86 + k.rand() * 0.22 : Y - 0.06, tall ? 0.17 : 0.15, undefined, tall); }
    k.paint(P.timber).beam([x, Y - 0.38, -W - 0.12], [x, Y - 0.38, W + 0.1], 0.18, 0.2); if (i % 2) k.beam([x + 0.17, 0.2, -W + 0.2], [x + 0.17, Y - 0.45, W - 0.2], 0.05, 0.15); else k.beam([x + 0.17, 0.25, W - 0.2], [x + 0.17, Y - 0.45, -W + 0.2], 0.05, 0.15);
  }
  // Two that went soft and were given a partner, one that was given a boot.
  for (const [x, z] of [[193.3, W - 0.1], [209.6, -W + 0.08]]) { pile(k, x, z, Y - 0.3, 0.11, 0.01); k.paint(P.rust).box(0.72, 0.07, 0.36, x - 0.2, 0.95, z).box(0.72, 0.07, 0.36, x - 0.2, 1.38, z); }
  k.paint(P.concrete).lathe([[0.31, -2], [0.3, 0.72], [0.24, 0.86]], 9, 201.1, 0, -W + 0.12);
  // Bull rail along both edges, on blocks, worn away where feet go over it.
  const gate = BERTH.x - 0.6;
  for (let x = x0 + 0.35; x < 213.5;) { const l = 1.9 + k.rand() * 1.5, e = Math.min(213.8, x + l); for (const s of [-1, 1]) { if (s > 0 && x < gate + 1.05 && e > gate - 0.95) continue; if (s < 0 && x < 203.3 && e > 201.2) continue; k.paint(k.rand() > 0.85 ? NEW : P.timber).box(e - x - 0.03, 0.12, 0.15, (x + e) / 2, Y + 0.06, s * (W - 0.13), { bottom: true }); for (const q of [x + 0.25, e - 0.25]) k.box(0.16, 0.06, 0.13, q, Y, s * (W - 0.13), { bottom: true, top: true }); } x = e; }
  k.paint({ c: 0x8d8f8c, m: P.steel.m }).box(1.75, 0.014, 0.34, gate, Y, W - 0.14, { bottom: true });
  // Rail on the weather side. White once a year whether it needs it or not.
  const rail = (a: number, b: number, z: number) => { const n = Math.round((b - a) / 2.1); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; k.paint(P.white).box(0.095, 1.0, 0.095, x, Y, z, { bottom: true, top: true }); if (i < n) { const e = a + (b - a) * (i + 1) / n; k.paint(i === 3 ? NEW : P.white).beam([x, Y + 1.02 + (k.rand() - 0.5) * 0.015, z], [e, Y + 1.02, z], 0.13, 0.05); k.paint(P.white).beam([x, Y + 0.54, z], [e, Y + 0.54, z], 0.035, 0.1); } } };
  rail(203.35, 213.7, -W + 0.12); rail(188.25, 190.2, -W + 0.12);
  k.paint(P.white); for (const z of [-W + 0.12, -0.35]) k.box(0.1, 2.72, 0.1, x0 + 0.2, Y, z, { bottom: true }); k.beam([x0 + 0.2, Y + 1.02, -W + 0.12], [x0 + 0.2, Y + 1.02, -0.35], 0.05, 0.13).beam([x0 + 0.2, Y + 0.54, -W + 0.12], [x0 + 0.2, Y + 0.54, -0.35], 0.1, 0.035);
  // One board, two readings, depending on which way you are going.
  k.at(x0 + 0.2, Y + 2.18, -W / 2 - 0.1, 0, k => { k.paint(P.river).box(0.05, 0.5, 2.85, 0, 0, 0); k.paint(P.white).box(0.16, 0.035, 2.95, 0, 0.5, 0); k.push().move(-0.03, 0, 0).turn(-HALF).paint(P.cream).letters('BELLWETHER', 0.3, 0, 0.1, 0, { weight: 0.05, track: 0.3 }).pop(); k.push().move(0.03, 0, 0).turn(HALF).paint(tint(P.cream, 0xcfc3a6)).letters('MIND HOW YOU GO', 0.152, 0, 0.175, 0, { weight: 0.028, hand: 0.05 }).pop(); });
  // Ring on the inside post, low enough to tie up to from a dinghy. It knocks if you lift it.
  k.push().move(x0 + 0.252, Y + 1.03, -0.35).turn(HALF).paint(P.rust).box(0.066, 0.12, 0.012, 0, -0.07, 0.006, { bottom: true }).paint(P.steel).torus(0.052, 0.0085, 0, -0.045, 0.022, 9, 3).pop(); k.anchor('rail.post', x0 + 0.29, Y + 0.96, -0.35);
  lamps(k); stage(k); iron(k); clutter(k);
  flat(k, x0 + 0.3, -W + 0.2, land + 0.02, W - 0.05, Y); ramp(k, land, Y, 0, 216.04, LAND.bankTop, 0, W * 2 - 0.2);
  k.solid(10.4, 0.12, 208.5, -W + 0.12, Y, 1.1).solid(2, 0.12, 189.2, -W + 0.12, Y, 1.1).solid(0.12, 2.2, x0 + 0.2, -1.4, Y, 1.1);
  k.mark('landing.gangway', gate, Y, W - 0.55, 0).mark('landing.head', x0 + 0.95, Y, 0.55, -HALF).mark('landing.root', 212.6, Y, 1.1, -HALF + 0.35).mark('landing.launch', L.x + 0.4, STAGE.y, STAGE.z0 + 0.5, Math.PI).mark('landing.pierRail', 207.15, Y, -W + 0.5, Math.PI, 'lean');
  return finish(k);
}
function lamps(k: Kit) {
  // Gas once. You can still see where the pipe came up.
  for (const [i, [x, z, face]] of ([[194.1, -W + 0.36, 0], [203.05, -W + 0.28, 0.5], [211.6, W - 0.3, Math.PI]] as const).entries()) k.at(x, Y, z, face, k => {
    k.roll(i === 0 ? 0.025 : 0); k.ground(Y, 0.7, 0.7).paint(tint(P.riverDark, 0x1c3034)).lathe([[0.12, 0], [0.12, 0.1], [0.075, 0.17], [0.07, 0.95], [0.09, 0.98], [0.05, 1.05], [0.042, 2.95]], 9, 0, 0, 0, { caps: false }).noGround(); k.paint(P.iron).beam([-0.2, 2.5, 0], [0.2, 2.5, 0], 0.03).beam([0.09, 0, -0.03], [0.055, 0.96, -0.03], 0.022);
    gooseneck(k, 0, 2.75, 0.03, 0.5, i === 1 ? P.cream : P.riverDark, 0.2); k.anchor('townPierLamp' + i, 0, 2.65, 0.53).light(0, 2.6, 0.55, { r: 9, p: 0.85, name: 'townPierLamp' + i }).solid(0.26, 0.26, 0, 0, 0, 2.2, true);
  });
}
function stage(k: Kit) {
  const { x0, x1, z0, z1, y, top } = STAGE, mid = (z0 + z1) / 2, wide = z1 - z0;
  // Lower deck: always damp, green at the edges.
  for (let x = x0; x < x1 - 0.05; x += 0.2) k.paint(k.rand() > 0.8 ? tint(P.deck, 0x6f6a55) : tint(GREY, 0x665f52)).box(0.186, 0.045, wide + k.rand() * 0.06, x + 0.1, y - 0.045 + (k.rand() - 0.5) * 0.016, mid, { bottom: true });
  k.paint(P.slime).beam([x0, y - 0.15, z0 + 0.14], [x1, y - 0.15, z0 + 0.14], 0.14, 0.2).beam([x0, y - 0.15, z1 - 0.1], [x1, y - 0.15, z1 - 0.1], 0.14, 0.2);
  for (const [x, h] of [[x0 + 0.2, 2.75], [193.6, 0.66], [196.5, 2.35], [x1 - 0.1, 2.9]]) pile(k, x, z0 - 0.02, h, 0.13, 0.01, h > 1);
  for (const x of [x0 + 0.2, 194.8]) pile(k, x, z1 - 0.1, y - 0.06, 0.12);
  // Landing at the head of the steps, then down.
  for (let x = top; x < 203.2; x += 0.2) k.paint(GREY).box(0.186, 0.045, wide + 0.1, x + 0.1, Y - 0.045 + (k.rand() - 0.5) * 0.01, mid + 0.03, { bottom: true });
  for (const x of [top + 0.1, 203.1]) pile(k, x, z0, x > 203 ? Y + 1.0 : Y + 1.02, 0.12, 0); k.paint(P.white).beam([top + 0.1, Y + 1.0, z0], [203.1, Y + 1.0, z0], 0.1, 0.05).beam([203.12, Y + 1.0, z0], [203.12, Y + 1.0, -W + 0.1], 0.05, 0.1); k.beam([top + 0.1, Y + 0.5, z0], [203.1, Y + 0.5, z0], 0.03, 0.09);
  const n = 6, run = (top - x1) / n, drop = (Y - y) / n; k.paint(P.timber); for (const z of [z0 + 0.1, z1 - 0.06]) k.beam([top + 0.05, Y - 0.17, z], [x1 - 0.05, y - 0.02, z], 0.07, 0.24);
  for (let i = 1; i < n; i++) k.paint(i === 4 ? NEW : tint(GREY, 0x6f665a)).box(run + 0.04, 0.045, wide - 0.1, top - (i - 0.5) * run, Y - i * drop - 0.045, mid);
  k.paint(P.white).beam([top + 0.1, Y + 1.0, z0], [x1 - 0.1, y + 1.12, z0], 0.05, 0.09); k.paint(P.rope).sag([x1 - 0.1, y + 0.95, z0], [196.5, y + 0.95, z0], 0.16, 0.017, 7, 5);
  // Cleats, a bucket of nothing, and the weight that stops the stage thinking for itself.
  for (const x of [L.x - 2.4, L.x + 2.6]) k.at(x, y, z0 + 0.22, 0, k => k.paint(P.iron).box(0.12, 0.05, 0.07, 0, 0, 0).beam([-0.17, 0.085, 0], [0.17, 0.085, 0], 0.036)); k.anchor('townLaunchBollard', L.x - 2.4, y + 0.1, z0 + 0.22); coil(k, L.x + 1.7, y, z1 - 0.32, 0.2, 3); k.paint(P.rubber); for (const x of [193.0, 197.2]) k.push().move(x, 0.42, z0 - 0.12).turn(Math.PI).torus(0.27, 0.1, 0, 0, 0, 12, 6).pop();
  flat(k, x0 + 0.1, z0 + 0.15, x1 + 0.05, z1 - 0.05, y); ramp(k, top, Y, mid, x1, y, mid, wide - 0.2); flat(k, top - 0.02, z0 + 0.15, 203, z1 + 0.35, Y); k.solid(1.6, 0.12, 202.35, z0, Y, 1.1).solid(0.12, 1.7, 203.12, mid, Y, 1.1).solid(2.6, 0.1, 200.4, z0, y, 1.8);
}
function iron(k: Kit) {
  for (const [n, x] of [['Bow', BERTH.x + 8.6], ['Stern', BERTH.x - 7.4]] as const) { const z = W - 0.42; k.paint(P.iron).lathe([[0.18, 0], [0.16, 0.06], [0.11, 0.14], [0.1, 0.32], [0.17, 0.4], [0.18, 0.46], [0.13, 0.5]], 12, x, Y, z); k.paint(P.rope); for (let i = 0; i < 2; i++) k.push().move(x, Y + 0.17 + i * 0.046, z).pitch(HALF).torus(0.13, 0.022, 0, 0, 0, 12, 4).pop(); k.anchor('townBollard' + n, x, Y + 0.26, z).solid(0.36, 0.36, x, z, Y, 0.5, true); }
  // Rubbing timbers and tyres for the Soonest, who comes in the way some people sit down.
  for (const [i, x] of [192, 194.6, 197.4, 202.6, 205.8, 208.4].entries()) { k.paint(P.timber).box(0.26, 2.0, 0.12, x, 0.0, W + 0.1, { bottom: true }); if (i % 2 === 0) { k.paint(P.rubber).push().move(x + 0.02, 0.98, W + 0.26).torus(0.32, 0.12, 0, 0, 0, 13, 6).pop(); k.paint(P.rope).tube([[x, 1.28, W + 0.24], [x, 1.7, W + 0.17], [x, Y + 0.13, W - 0.12]], 0.017, 4, false); } }
  for (const s of [-0.19, 0.19]) k.paint(P.rust).beam([210.5 + s, -1.3, W + 0.12], [210.5 + s, Y + 0.7, W + 0.12], 0.032); for (let i = 0; i < 8; i++) k.beam([210.32, -1 + i * 0.36, W + 0.12], [210.68, -1 + i * 0.36, W + 0.12], 0.024);
}
function clutter(k: Kit) {
  // End of the pier: whoever was fishing has gone for bait.
  k.at(189.3, Y, 1.35, 0.35, k => { crate(k, 0.5, 0.33, 0.36, P.pale); k.paint({ c: 0x6d5a72, m: P.canvas.m }).soft(0.42, 0.05, 0.32, 0, 0.33, 0, 0.02); k.solid(0.5, 0.4, 0, 0, 0, 0.4); }); bucket(k, 188.75, Y, 1.75, tint(P.steel, 0x8d9ba0), 0.13, 0.24); k.paint(P.iron).cyl(0.035, 0.34, 188.35, Y - 0.02, 0.95, 7); k.paint(tint(P.pale, 0x9a7440)).tube([[188.36, Y + 0.1, 0.95], [187.6, Y + 1.1, 0.98], [186.3, Y + 2.2, 1.0]], t => 0.014 - t * 0.01, 5, false); k.paint(P.cream).sag([186.32, Y + 2.18, 1.0], [184.9, 0.02, 1.5], 0.1, 0.0025, 6, 3); k.mark('landing.fishing', 189.3, Y, 1.3, -HALF, 'perch', 0.38).mark('landing.fishing1', 188.62, Y, 0.42, -HALF);
  // A line for crabs, tied to the rail and forgotten.
  k.paint(P.rope).tube([[206.9, Y + 1.0, -W + 0.12], [206.9, Y + 0.5, -W], [206.93, 0.6, -W - 0.1], [206.9, -0.4, -W - 0.12]], 0.006, 4, false).push().move(206.9, Y + 1.0, -W + 0.12).turn(HALF).torus(0.04, 0.009, 0, 0, 0, 8, 4).pop();
  // Timetable, under its own small roof. The glass went; the drawing pins held.
  k.at(205.6, Y, -W + 0.26, 0, k => { k.paint(P.timber).box(0.085, 2.05, 0.085, -0.56, 0, 0).box(0.085, 2.05, 0.085, 0.56, 0, 0); k.paint(P.river).box(1.14, 0.9, 0.05, 0, 1.08, 0); k.paint(P.white).push().move(0, 2.06, 0.03).pitch(0.22).box(1.4, 0.035, 0.36).pop(); k.paint(P.cream).letters('FERRY', 0.15, 0, 1.79, 0.028, { weight: 0.027 }); note(k, -0.22, 1.42, 0.031, 0.52, 0.56, 9); note(k, 0.33, 1.52, 0.031, 0.3, 0.22, 3, 0.05, tint(P.paper, 0xd7c48e)); note(k, 0.3, 1.24, 0.031, 0.2, 0.26, 4, -0.07); k.anchor('townTimetable', -0.22, 1.42, 0.05).solid(1.3, 0.2, 0, 0, 0, 2.1); });
  // Somebody else's parcels, always.
  k.at(213.0, Y, -1.75, 0.12, k => { k.paint(P.teal).box(1.0, 0.05, 0.6, 0, 0.36, 0); k.paint(P.timber).beam([-0.46, 0.4, 0.24], [-1.15, 0.86, 0.24], 0.04).beam([-0.46, 0.4, -0.24], [-1.15, 0.86, -0.24], 0.04).beam([-1.13, 0.85, -0.27], [-1.13, 0.85, 0.27], 0.035); k.paint(P.iron); for (const z of [-0.33, 0.33]) k.push().move(0.12, 0.19, z).torus(0.18, 0.024, 0, 0, 0, 13, 5).pop(); k.beam([-0.4, 0, 0.2], [-0.4, 0.36, 0.2], 0.03).beam([-0.4, 0, -0.2], [-0.4, 0.36, -0.2], 0.03); k.paint(tint(P.paper, 0xa88658)).box(0.46, 0.3, 0.38, 0.2, 0.41, 0.05, { bottom: true }); k.push().move(-0.22, 0.41, -0.06).turn(0.2).box(0.3, 0.18, 0.34, 0, 0, 0, { bottom: true }).pop(); k.paint(P.rope).box(0.464, 0.302, 0.012, 0.2, 0.41, 0.05).box(0.012, 0.302, 0.384, 0.2, 0.41, 0.05); k.solid(1.6, 0.7, -0.15, 0, 0, 0.9); });
  coil(k, 191.6, Y, 2.0, 0.28, 5); k.at(197.2, Y, -2.12, 0.05, k => { crate(k, 0.62, 0.3, 0.42, tint(P.pale, 0x9b8a6a)); k.paint(tint(P.rope, 0x5e6a58)); for (let i = 0; i < 5; i++) k.push().move(-0.18 + i * 0.09, 0.27, (i % 2) * 0.08 - 0.04).pitch(HALF).turn(i).torus(0.1, 0.02, 0, 0, 0, 8, 4).pop(); k.solid(0.62, 0.42, 0, 0, 0, 0.35); });
}
