// In arm's reach on the river wall. Local y starts on the apron. The
// outside face of the corrugated sheet is z = 0, its plinth reaches .13.
import type { Kit, V3 } from '../../kit.ts';
import { P } from '../palette.ts';
import { Q, tint } from './bits.ts';
import { BENCH, STEP, Y } from './plan.ts';

const red = { ...Q.wineIron, c: 0xb34327, vary: .05 };

function sand(k: Kit, shut: boolean, wear: number) {
  // The old board carries the hooks, with the sign screwed to its face.
  k.paint(Q.block).box(1.58, .31, .084, 0, 1.285, .038);
  k.paint(tint(Q.wine, 0x9b7153, wear * .68)).box(1.55, .205, .025, 0, 1.38, .091);
  k.paint(tint(Q.enamelIn, 0xb0996a, wear)).letters('FIRE SAND', .132, 0, 1.417, .108, { weight: .023, hand: .04 });
  k.near(k => {
    for (const x of [-.726, .726]) {
      k.paint(Q.galv).push().move(x, 1.483, .1).pitch(Math.PI / 2).cyl(.017, .011, 0, 0, 0, 6).pop();
    }
  });
  for (const i of [-1, 0, 1]) {
    k.push().move(i * .5, 0, 0);
    k.paint(Q.rust).box(.076, .09, .023, 0, 1.292, .09);
    k.paint(Q.galv).tube([[0, 1.34, .08], [0, 1.323, .18], [0, 1.328, .206], [0, 1.356, .232], [0, 1.383, .23]], .013, 5);
    if (!shut) {
      k.push().move(0, .88, .2);
      k.paint(tint(red, 0x6d3328, .26 * wear + (i === 0 ? .22 : 0)));
      k.lathe([[.102, 0], [.145, .27], [.136, .27], [.124, .19]], 12, 0, 0, 0, { caps: false });
      // Returns at the foot and lip keep the enamel out of the rust.
      k.paint(Q.galv).cyl(.107, .014, 0, -.002, 0, 12);
      k.paint(Q.bright).lathe([[.147, .26], [.153, .274], [.146, .283], [.135, .27]], 12, 0, 0, 0, { caps: false });
      k.paint(Q.enamelIn).lathe([[.127, .14], [.131, .166]], 18, 0, 0, 0, { caps: false });
      k.paint(P.sand).cyl(.131, .017, 0, .2 + i * .01, 0, 12, .108);
      for (const side of [-1, 1]) k.paint(Q.rust).box(.026, .062, .042, side * .14, .206, 0);
      k.paint(Q.bright).tube([[-.146, .238, 0], [-.137, .365, 0], [-.093, .43, 0], [-.04, .468, -.004],
        [.04, .468, -.004], [.093, .43, 0], [.137, .365, 0], [.146, .238, 0]], .0085, 5, false);
      k.pop();
    }
    k.pop();
  }
  k.solid(1.52, shut ? .25 : .36, 0, shut ? .12 : .18, shut ? 1.28 : .87, shut ? .32 : .73);
}

function reel(k: Kit, shut: boolean, wear: number) {
  // Kick back above the plinth to come up behind the bottom turn.
  k.paint(tint(Q.galv, 0x785441, wear)).tube([[0, 0, .17], [0, .54, .17], [0, .64, .091], [0, 1.08, .091]], .038, 8, false);
  k.paint(Q.steelRed).cyl(.064, .095, 0, -.02, .17, 8).cyl(.052, .08, 0, .43, .17, 8);
  k.paint(P.iron).box(.102, .058, .2, 0, .441, .096);
  k.paint(Q.rust).box(.28, .24, .07, 0, .96, .035);
  if (shut) {
    k.paint(Q.rust).cyl(.052, .04, 0, 1.08, .091, 6);
    k.solid(.24, .24, 0, .12, 0, 1.12);
    return;
  }
  // One length of woven hose, wound out from the boss to the loose end.
  const coil: V3[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = i * Math.PI / 8, r = .14 + .19 * i / 64;
    coil.push([r * Math.cos(a), 1.08 + r * Math.sin(a), .177]);
  }
  coil.push([.34, 1.23, .18], [.385, 1.272, .19], [.432, 1.26, .195], [.464, 1.211, .2], [.47, .847, .2]);
  k.paint(tint(Q.linen, 0xab8764, wear + .12)).tube(coil, .025, 5, false);
  k.paint(red).push().move(0, 1.08, .065).pitch(Math.PI / 2);
  k.cyl(.136, .16, 0, 0, 0, 12);
  k.lathe([[.336, .152], [.347, .171], [.324, .178], [.323, .155]], 18, 0, 0, 0, { caps: false });
  for (let i = 0; i < 3; i++) k.push().turn(i * Math.PI / 3 + .22).box(.665, .02, .025, 0, .148, 0).pop();
  k.paint(P.brass).cyl(.046, .032, 0, .16, 0, 8);
  k.paint(Q.enamelIn).cyl(.024, .007, 0, .19, 0, 6).pop();
  k.paint(P.iron).box(.115, .034, .19, .47, .86, .094);
  k.paint(P.brass).lathe([[.019, 0], [.03, .105], [.045, .125], [.045, .153], [.032, .17]], 8, .47, .694, .2);
  k.paint(red).cyl(.034, .055, .47, .734, .2, 8);
  k.solid(.93, .27, .082, .135, 0, 1.45);
}

export function firePoint(k: Kit, s: (z: number) => number, shut: boolean, kept: number) {
  k.seeded(726, k => {
    k.push().move(s(1.2), Y, 0); sand(k, shut, 1 - kept); k.pop();
    k.push().move(s(-.4), Y, 0); reel(k, shut, 1 - kept); k.pop();
  });
}

/** The concrete curb runs behind the toe of the door. Bring the frame
 * past it and set the foot of the leaf directly on the step. */
export function smallDoor(k: Kit, x: number, shut: boolean, kept: number, lit: number) {
  k.push().move(x, Y, 0);
  // The paving pitches by up to a centimetre across each pour.
  k.paint(P.concrete).box(2 * STEP.half, .152, .7, 0, -.012, STEP.toe - .35);
  k.solid(2 * STEP.half, .7, 0, STEP.toe - .35, 0, .3);
  k.paint(P.white).box(1.16, 2.2, .16, 0, .14, .07);
  k.paint(P.iron).box(.969, 2.08, .02, 0, .14, .151);
  k.paint(tint(P.teal, 0x594739, (1 - kept) * .47)).box(.94, 2.056, .054, 0, .155, .159);
  k.paint(Q.galv).box(.93, .216, .01, 0, .174, .19);
  k.paint(Q.dadoOld).box(.58, .594, .044, 0, 1.268, .199);
  if (shut) {
    k.paint(Q.ply).box(.606, .618, .03, 0, 1.259, .233);
    k.paint(Q.topOld).beam([-.335, 1.34, .26], [.344, 1.74, .26], .079, .035);
  } else {
    for (const dx of [-1, 1]) for (const dy of [0, 1]) {
      const light = (.52 + dy * .13 + dx * .045) * lit;
      k.paint({ ...P.glass, c: 0x8f6845, glow: light }).box(.248, .258, .01, dx * .124, 1.307 + dy * .258, .226);
    }
    k.paint(P.cream).box(.02, .517, .016, 0, 1.305, .24).box(.502, .024, .016, 0, 1.546, .24);
  }
  k.paint(P.brass).box(.062, .198, .021, .37, 1.016, .191).ball(.04, .04, .042, .37, 1.146, .237, 7, 4);
  k.paint(P.iron).box(.01, .027, .005, .37, 1.055, .203);
  for (const y of [.478, 1.844]) k.paint(Q.enamel).box(.091, .127, .018, -.457, y, .189).cyl(.016, .12, -.485, y, .203, 5);
  k.near(k => {
    for (const dx of [-.416, .416]) for (const y of [.206, .36]) k.paint(Q.rust).box(.016, .016, .008, dx, y, .196);
  });
  k.pop();
}

export function yardBench(k: Kit, x: number, kept: number) {
  k.push().move(x, Y, BENCH.out);
  k.paint(tint(P.pale, 0x665244, (1 - kept) * .36)).box(2.4, .05, .16, 0, .42, .1).box(2.4, .05, .16, 0, .42, -.09);
  k.paint(Q.block).box(2.21, .069, .07, 0, .108, 0);
  for (const e of [-1, 0, 1]) {
    const a = e * BENCH.leg;
    k.paint(P.timber).box(.114, .07, .36, a, .35, 0);
    for (const d of [-1, 1]) {
      k.beam([a, .37, d * .091], [a, .022, d * BENCH.splay], .082, .07);
      k.paint(Q.enamel).box(.094, .06, .09, a, -.012, d * BENCH.splay).paint(P.timber);
    }
    k.box(.09, .074, .293, a, .104, 0);
    if (e) k.paint(Q.beam).beam([a, .156, 0], [a * .682, .433, 0], .06);
  }
  k.solid(2.4, .4, 0, 0, 0, .5);
  k.mark('works.bench0', -.7, 0, .16, 0, 'sit', .47).mark('works.bench1', .55, 0, .16, 0, 'sit', .47);
  k.pop();
}

/** A discarded wooden prop. Broad at the shoulder, twisted from
 * root to tip. A strip of brass turned round each leading edge. */
export function airscrew(k: Kit, x: number, kept: number) {
  k.push().move(x, Y + 2.717, .113).roll(.075);
  k.paint(P.iron).push().pitch(Math.PI / 2).cyl(.108, .154, 0, -.123, 0, 14).pop();
  const blade = [
    [.057, .071, .003, .029, .05], [.22, .068, .019, .023, .055],
    [.46, .109, .022, .021, .04], [.68, .11, .006, .018, .025],
    [.838, .099, -.012, .015, .019], [.962, .075, -.029, .012, .015],
    [1.013, .039, -.037, .009, .01], [1.022, .008, -.038, .005, .003],
  ];
  for (const a of [0, Math.PI]) {
    k.push().roll(a);
    const sections = blade.map(([u, w, v, h, rake]) => {
      const ring: V3[] = [];
      for (let j = 0; j < 8; j++) {
        const t = j * Math.PI / 4, c = Math.cos(t);
        ring.push([u, v + w * c, h * Math.sin(t) + rake * c]);
      }
      return ring;
    });
    k.paint(tint({ ...Q.beam, c: 0x9b5831 }, 0x62503c, (1 - kept) * .45)).skin(sections, { caps: true });
    k.paint(P.brass).tube(sections.slice(2).map(t => t[0]), .008, 4, false);
    for (const [start, shade] of [[.826, Q.enamelIn], [.86, red]] as const) {
      const band = [start, start + .024].map(x => sections[4].map(([u, y, z], j): V3 => {
        const next = x < u ? 3 : 5, [a, b, c] = sections[next][j], f = (x - u) / (a - u);
        return [x, y + f * (b - y) + .002 * Math.cos(j * Math.PI / 4), z + f * (c - z) + .002 * Math.sin(j * Math.PI / 4)];
      }));
      k.paint(shade).skin(band);
    }

    k.pop();
  }
  k.paint(Q.block).push().pitch(Math.PI / 2).cyl(.116, .152, 0, -.071, 0, 14);
  k.paint(P.brass).cyl(.092, .019, 0, .079, 0, 12);
  k.paint(P.iron).cyl(.031, .024, 0, .093, 0, 8);
  k.paint(Q.galv);
  for (let i = 0; i < 6; i++) k.push().turn(i * Math.PI / 3).cyl(.009, .012, .063, .095, 0, 5).pop();
  k.pop().pop();
}
