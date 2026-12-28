// The two piers. Same carpenter, different decades.
import { Kit, type Mesh, type V3 } from '../kit.ts';
import { LAND } from '../../core/places.ts';
import { GANG } from './ferry.ts';
import { P } from './palette.ts';

function lampPost(k: Kit, x: number, y: number, z: number, arm = 1, name?: string) {
  k.at(x, y, z, 0, k => {
    k.paint(P.iron).lathe([[0.11, 0], [0.09, 0.12], [0.055, 0.2], [0.045, 3.1]], 9); k.tube([[0, 3.0, 0], [0.05 * arm, 3.24, 0], [0.28 * arm, 3.36, 0], [0.5 * arm, 3.3, 0]], 0.024, 6);
    k.paint(P.iron).lathe([[0.02, 0.2], [0.05, 0.17], [0.19, 0.04], [0.2, 0.0]], 12, 0.52 * arm, 3.08, 0, { caps: false }); k.paint(P.lamp).ball(0.085, 0.09, 0.085, 0.52 * arm, 3.06, 0, 9, 7);
    if (name) k.anchor(name, 0.52 * arm, 3.02, 0);
  });
}
function pile(k: Kit, x: number, z: number, top: number, r = 0.15) {
  const lean = (k.rand() - 0.5) * 0.05;
  const ring = (y: number, q: number): V3[] => Array.from({ length: 8 }, (_, i) => { const a = -i / 8 * Math.PI * 2; return [x + lean * (y - top) + q * Math.cos(a), y, z + q * Math.sin(a)]; });
  k.paint(P.slime).skin([ring(-2.2, r * 1.1), ring(-0.1, r * 1.13), ring(0.42 + k.rand() * 0.16, r * 1.05)]); k.paint(P.pile).skin([ring(0.42, r), ring(top, r * 0.97)], { caps: true });
}

export function yardPier(): Mesh {
  const k = new Kit(220), { x0, x1, z } = LAND.yardPier, y = LAND.pierDeck, w = x1 - x0, mid = (x0 + x1) / 2;
  // The marks, distant pier and walking surface include the top five
  // centimetres of plank. The beams reach five below the datum.
  k.paint(P.pier).boards(w, z * 2, mid, y + .05, 0, { thick: .10, board: 0.2, along: 'z', gap: 0.016, wobble: 0.011 });
  // The head widens so two boats can lie at once.
  k.boards(13, 3.1, x1 - 6.5, y + .05, -z - 1.55, { thick: .10, board: 0.2, along: 'z', gap: 0.016, wobble: 0.011 });
  k.paint(P.timber); for (const zz of [-z + 0.2, 0, z - 0.2]) k.beam([x0, y - 0.17, zz], [x1, y - 0.17, zz], 0.18, 0.24); k.beam([x1 - 13, y - 0.17, -z - 2.9], [x1, y - 0.17, -z - 2.9], 0.18, 0.24);
  for (let x = x0 + 3.4; x <= x1 + 0.1; x += 4.55) { for (const zz of [-z + 0.1, z - 0.1]) pile(k, x, zz, y + (zz > 0 && k.rand() > 0.55 ? 0.9 : -0.05)); k.paint(P.timber).beam([x, y - 0.35, -z], [x, y - 0.35, z], 0.16, 0.2).beam([x + 0.16, 0.3, -z + 0.1], [x + 0.16, y - 0.4, z - 0.1], 0.06, 0.16); }
  for (const x of [x1 - 12.6, x1 - 8.4, x1 - 4.2, x1 - 0.2]) pile(k, x, -z - 2.95, y + (x > x1 - 1 ? 0.95 : 0.55), 0.17);
  // A kerb to catch dropped things, worn through at the berth.
  k.paint(P.timber); for (let x = x0 + 1; x < x1 - 2; x += 3.05) { k.box(2.85, 0.13, 0.15, x + 1.4, y + 0.05, -z + 0.12); if (Math.abs(x + 1.4 - (LAND.berthWest.x - 0.6)) > 1.9) k.box(2.85, 0.13, 0.15, x + 1.4, y + 0.05, z - 0.12); }
  // Handrail on the weather side only. The other side is for boats.
  for (let x = x0 + 1.2; x < x1 - 14; x += 2.45) { k.paint(P.white).box(0.09, 1.02, 0.09, x, y, -z + 0.12); if (x + 2.45 < x1 - 13) { k.beam([x, y + 1.03, -z + 0.12], [x + 2.45, y + 1.03, -z + 0.12], 0.12, 0.05); k.beam([x, y + 0.55, -z + 0.12], [x + 2.45, y + 0.55, -z + 0.12], 0.035, 0.1); } }
  let n = 0; for (const x of [x0 + 8, x0 + 24, x0 + 40, x1 - 1.4]) lampPost(k, x, y, -z + (x > x1 - 5 ? -2.7 : 0.32), x > x1 - 5 ? -1 : 1, 'pierLamp' + n++);
  // Iron for the boats.
  for (const [x, zz] of [[LAND.berthWest.x + 8.6, z - 0.42], [LAND.berthWest.x - 7.4, z - 0.42], [LAND.launchWest.x - 2.6, -z - 2.5], [LAND.launchWest.x + 2.8, -z - 2.5]] as const) { k.paint(P.iron).lathe([[0.17, 0], [0.15, 0.06], [0.1, 0.13], [0.095, 0.3], [0.17, 0.37], [0.18, 0.43], [0.13, 0.48]], 14, x, y, zz); k.paint(P.rope); for (let i = 0; i < 3; i++) k.push().move(x, y + 0.16 + i * 0.045, zz).pitch(Math.PI / 2).torus(0.125, 0.024, 0, 0, 0, 14, 5).pop(); }
  k.anchor('bollardBow', LAND.berthWest.x + 8.6, y + 0.24, z - 0.42).anchor('bollardStern', LAND.berthWest.x - 7.4, y + 0.24, z - 0.42).anchor('launchBollard', LAND.launchWest.x - 2.6, y + 0.24, -z - 2.5);
  // Working clutter: crab pots, a barrow, a coil, a bucket somebody will want back.
  const pot = (x: number, yy: number, zz: number, r: number) => k.at(x, yy, zz, r, k => { k.paint(P.pale); for (const h of [0, 0.36]) k.box(0.62, 0.03, 0.44, 0, h, 0); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.03, 0.38, 0.03, a * 0.29, 0, b * 0.2); k.paint({ ...P.rope, c: 0x6b6f58 }); for (let i = -3; i <= 3; i++) { k.beam([i * 0.09, 0.02, 0.215], [i * 0.09 + 0.05, 0.37, 0.215], 0.008); k.beam([i * 0.09, 0.37, -0.215], [i * 0.09 + 0.05, 0.02, -0.215], 0.008); } });
  pot(x0 + 16, y, -z + 0.75, 0.2); pot(x0 + 16.7, y, -z + 0.72, -0.1); pot(x0 + 16.3, y + 0.4, -z + 0.75, 0.4); pot(x0 + 33, y, -z + 0.7, 0.05);
  k.at(x0 + 29.5, y, -z + 0.9, 0.35, k => { k.paint(P.teal).box(1.0, 0.36, 0.55, 0, 0.33, 0, { top: true }); k.paint(P.timber).beam([-0.5, 0.4, 0.22], [-1.25, 0.6, 0.24], 0.045).beam([-0.5, 0.4, -0.22], [-1.25, 0.6, -0.24], 0.045); k.paint(P.iron).push().move(0.5, 0.2, 0).torus(0.19, 0.03, 0, 0, 0, 16, 6).pop(); k.beam([-0.42, 0, 0.2], [-0.4, 0.36, 0.2], 0.035).beam([-0.42, 0, -0.2], [-0.4, 0.36, -0.2], 0.035); });
  k.paint({ c: 0x8d9ba0, m: 2 }).lathe([[0.11, 0], [0.15, 0.27], [0.155, 0.28], [0.14, 0.27], [0.105, 0.02]], 14, x1 - 15.4, y, -z + 0.55, { caps: false }); k.paint(P.rope); for (let i = 0; i < 6; i++) k.push().move(x1 - 10.2, y + 0.03 + i * 0.05, -z - 2.0).pitch(Math.PI / 2).torus(0.33 - i * 0.02, 0.028, 0, 0, 0, 18, 5).pop();
  // A bench for people who have already missed it.
  k.at(x1 - 9.6, y, -z + 0.55, 0, k => { k.paint(P.pale); for (let i = 0; i < 3; i++) k.box(1.7, 0.04, 0.12, 0, 0.44, -0.14 + i * 0.14); k.box(1.7, 0.1, 0.035, 0, 0.66, -0.25).box(1.7, 0.1, 0.035, 0, 0.82, -0.28); k.paint(P.iron); for (const x of [-0.7, 0.7]) k.beam([x, 0, 0.12], [x, 0.44, 0.12], 0.045).beam([x, 0, -0.2], [x, 0.9, -0.29], 0.045); k.anchor('pierBench', 0, 0.48, 0); });
  // Timetable board.
  k.at(x1 - 17.5, y, -z + 0.2, 0, k => { k.paint(P.river).box(1.25, 0.95, 0.06, 0, 1.15, 0); k.paint(P.white).box(1.35, 0.06, 0.1, 0, 2.1, 0); k.paint(P.timber).box(0.09, 2.1, 0.09, -0.6, 0, -0.03).box(0.09, 2.1, 0.09, 0.6, 0, -0.03); k.paint(P.cream).letters('FERRY', 0.17, 0, 1.86, 0.035, { weight: 0.03 }); k.paint(P.paper).box(0.72, 0.5, 0.012, -0.17, 1.24, 0.034); k.paint(P.black); for (let i = 0; i < 6; i++) k.letters(['6:40', '8:10', '12:20', '4:30', '6:10', '7:40'][i], 0.05, -0.36, 1.655 - i * 0.075, 0.042, { weight: 0.009, align: 'left' }); k.paint(P.oxblood).box(0.3, 0.01, 0.004, -0.27, 1.34, 0.043); k.anchor('timetable', -0.17, 1.5, 0.06); });
  // Walking, stopping, and what is in the way.
  k.floor(w + 4, z * 2, mid - 2, y + 0.05, 0).floor(13, 3.1, x1 - 6.5, y + 0.05, -z - 1.55);
  k.solid(w - 15, 0.14, x0 + (w - 15) / 2 + 0.6, -z + 0.12, y, 1.1);
  for (const [x, zz, a, b, h] of [[x0 + 16.3, -z + 0.75, 1.5, 0.6, 0.8], [x0 + 33, -z + 0.7, 0.7, 0.55, 0.4], [x0 + 29.3, -z + 0.9, 1.7, 0.7, 0.7], [x1 - 9.6, -z + 0.5, 1.75, 0.5, 0.9], [x1 - 17.5, -z + 0.2, 1.35, 0.2, 2.1], [x1 - 10.2, -z - 2, 0.75, 0.75, 0.35]] as const) k.solid(a, b, x, zz, y, h);
  for (const [x, zz] of [[LAND.berthWest.x + 8.6, z - 0.42], [LAND.berthWest.x - 7.4, z - 0.42], [LAND.launchWest.x - 2.6, -z - 2.5], [LAND.launchWest.x + 2.8, -z - 2.5]] as const) k.solid(0.4, 0.4, x, zz, y, 0.5, true);
  for (const x of [x0 + 8, x0 + 24, x0 + 40, x1 - 1.4]) { const zz = -z + (x > x1 - 5 ? -2.7 : 0.32), arm = x > x1 - 5 ? -1 : 1; k.solid(0.22, 0.22, x, zz, y, 3, true).light(x + 0.52 * arm, y + 3.02, zz, { r: 8.5, p: 1 }); }
  const GX = LAND.berthWest.x - 0.6, quarter = Math.PI / 2;
  k.mark('pier.head', GX - 1.6, y + 0.05, 0.6, 0.5).mark('pier.kit', GX - 0.95, y + 0.05, 1.05, 0.42).mark('pier.jo', GX - 2.05, y + 0.05, 1.5, quarter + 0.35).mark('pier.pay', GX - .77, y + .05, 2.03, quarter - .08)
    .mark('pier.kitPay', GX - .52, y + .05, 1.6, .72)
    .mark('pier.tolly', GX + .35, y + .05, 2.12, -quarter - .55).mark('pier.gang', GX, y + 0.05, 2.3, 0);
  // Leave the diagonal down to the launch clear for Jo when he lets her go.
  k.mark('pier.launch', LAND.launchWest.x - 0.6, y + 0.05, -z - 2.35, Math.PI)
    .mark('pier.launchKit', LAND.launchWest.x - 1.0, y + 0.05, -z - 1.29, Math.PI - 0.1)
    .mark('pier.launchJo', LAND.launchWest.x - 2.15, y + 0.05, -z - 1.55, quarter + 0.6)
    // The signal is given from the landward side of the iron. Keep the
    // approach to the step clear even as the other person is boarding.
    .mark('pier.byBollard', LAND.launchWest.x - 3.12, y + 0.05, -z - 2.05, 2.28)
    .mark('pier.bench', x1 - 9.9, y + 0.05, -z + 0.5, 0, 'sit', 0.44).mark('pier.bench1', x1 - 9.2, y + 0.05, -z + 0.5, 0, 'sit', 0.44);
  for (let i = 0; i < 5; i++) k.mark('pier.run' + i, x0 + 3 + i * 9.4, y + 0.05, (i % 2 ? 0.5 : -0.4), quarter);
  // The other side of the rails, where a train makes you wait.
  k.mark('crossing.kit', LAND.track - 3.5, 2.1, -0.55, quarter).mark('crossing.jo', LAND.track - 2.5, 2.1, .80, Math.PI - .43).mark('crossing.clear', LAND.track + 3.4, 2.1, 0, quarter);
  // Kit can see Jo against the boxcars, with the gaps between them to
  // her left. The coupling sound still comes from the track straight ahead.
  k.anchor('crossing.glance', LAND.track, 3.28, 2.35);
  k.anchor('crossing.train', LAND.track, 3.3, 0.4).anchor('crossing.gate', LAND.gate + 0.4, 3.1, -2.6).anchor('pier.rail', GX - 2.6, y + 1.05, -z + 0.12).anchor('pier.end', x1 - 2, y + 1.3, 0).anchor('pier.board', x1 - 17.5, y + 1.5, -z + 0.25).anchor('pier.water', x1 + 60, 1.5, -10);
  return k.build();
}

/** The gangway: hinged on the pier, resting on the boat, and never quite still. */
export function gangway(): Mesh {
  const k = new Kit(31); k.floor(1.95, 1.2, 0, 0.05, 0.95);
  k.paint(P.deck).boards(1.25, GANG.reach, 0, GANG.tread, GANG.reach / 2, { board: .24, along: 'x', gap: .012 });
  for (const x of [-GANG.rail, GANG.rail]) {
    // Bulk of the stringer stops short of the hull. A flat iron shoe
    // bears on the deck, without a pair of timbers buried through it.
    k.paint(P.timber).box(.08, .12, 1.23, x, -.127, .605, { bottom: true });
    k.paint(P.iron).box(.083, .024, .71, x, -.035, 1.535, { bottom: true });
  }
  k.paint(P.pale); for (let i = 1; i < 6; i++) k.box(1.1, 0.025, 0.035, 0, 0.03, i * 0.32); k.paint(P.iron).push().move(0, 0.0, 0).roll(Math.PI / 2).cyl(0.03, 1.3, 0, -0.65, 0, 8).pop();
  for (const x of [-GANG.rail, GANG.rail]) { k.paint(P.iron).beam([x, 0, 0.15], [x, 0.98, 0.15], 0.035).beam([x, 0, 1.75], [x, 0.98, 1.75], 0.035); k.paint(P.rope).sag([x, 0.95, 0.15], [x, 0.95, 1.75], 0.09, 0.017, 8); }
  return k.build();
}
