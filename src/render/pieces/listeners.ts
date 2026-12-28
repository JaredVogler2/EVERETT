// The people at the rail are usually seen across two hundred metres of
// water. These parts are only cut when the eye comes in along the quay.
// +Z faces the music. The upstage foot takes the weight.
import { Kit, M, type Paint, type V3 } from '../kit.ts';
import type { Listener } from './concert.ts';

const cloth = (c: number): Paint => ({ c, m: M.cloth, vary: .035 });
const skin = (c: number): Paint => ({ c, m: M.skin, vary: .02 });
const ink = cloth(0x292327), sole = cloth(0x211e20);
// Only the knit takes the individual dye. The same swatch colours
// the lifted sleeve, leaving the grip, wire, shade and face untouched.
const wool: Paint = { ...cloth(0xcccccc), v: 2 };
export const knit = M.cloth + 2 * 16;
const coats = [0x936348, 0x377076, 0x736942, 0x424f64, 0x9a5445, 0xb7aa88, 0x583e52, 0x648276,
  0x683f31, 0xc29858, 0x5e636e, 0xaca086, 0x467780, 0x483f42, 0x813e40, 0x61704f];

export function dye(p: Listener): V3 {
  const c = coats[Math.floor(p.tint * coats.length)], dim = (.96 + .12 * Math.cos(p.phase)) / 204;
  return [(c >> 16) * dim, ((c >> 8) & 255) * dim, (c & 255) * dim];
}
const faces = [0xaa7252, 0xc89571, 0xe0ac87, 0x704736, 0xb87f58, 0x8d563e, 0xe2b797, 0x9d6949];
const hair = [0x422925, 0x252026, 0x878078, 0x26242c, 0x422e20, 0x2e2222, 0x605146, 0x3a2420];

function head(k: Kit, style: number, face: Paint) {
  const crown = cloth(hair[style]), cap = style === 3 || style === 6;
  k.paint(face).cyl(.056, .16, 0, 1.385, .012, 6);
  k.push().move(0, 1.485, .042).turn((style % 3 - 1) * .143).pitch(style === 4 ? .08 : -.055);
  k.paint(face).push().size(.88, 1, 1.08)
    .lathe([[.044, 0], [.083, .042], [.103, .109], [.095, .174], [.064, .21]], 8, 0, 0, 0, { caps: false }).pop();
  for (const e of [-1, 1]) {
    k.paint(face).ball(.014, .028, .016, e * .089, .09, -.006, 4, 3);
    k.paint(ink).ball(.013, .005, .006, e * .034, .111, .095, 4, 2);
    k.paint(crown).tube([[e * .019, .126, .102], [e * .052, .122, .086]], .004, 3, false);
  }
  k.paint(face).tube([[0, .082, .102], [0, .087, .117], [0, .124, .103]], t => .012 - .009 * t, 4, false);
  k.paint(skin(0x7b4136)).tube([[-.016, .049, .094], [.016, .049, .094]], .003, 3, false);
  k.paint(crown).push().move(0, .132, -.015).pitch(-.46).size(.91, 1, 1.07)
    .lathe([[.084, -.056], [.114, -.009], [.103, .041], [.066, .083], [.017, .096]], 8).pop();
  if (style === 0 || style === 5) k.ball(.066, .058, .061, 0, .143, -.121, 6, 4);
  if (style === 1 || style === 7) k.ball(.094, .123, .063, 0, .053, -.08, 7, 4);
  if (cap) {
    k.paint(style === 3 ? cloth(0xb38960) : ink).lathe([[.118, .139], [.113, .197], [.06, .233]], 8);
    k.ball(.105, .012, .109, 0, .143, .075, 6, 3);
  }
  k.pop();
}

/** Local ankle and toe direction, also used by the contact shadows. */
export function stance(style: number, side: number) {
  const forward = side === (style % 2 ? 1 : -1);
  return { x: side * (forward ? .135 : .104), z: forward ? .105 : -.062, turn: side * .2 };
}

export function atRail(style: number) {
  const k = new Kit(2113 + style, 'exact'), coat = wool, face = skin(faces[style]);
  const side = style % 2 ? 1 : -1, turned = style === 3 || style === 4, pockets = style === 2 || style === 6;
  k.ground(0, .5, .48);
  for (const e of [-1, 1]) {
    const { x, z, turn } = stance(style, e);
    k.paint(sole).push().move(x, 0, z + .041).turn(turn).size(.73, 1, 1.48)
      .lathe([[.084, 0], [.088, .052], [.052, .095]], 6).pop();
    k.paint(style === 2 || style === 6 ? cloth(0x494845) : cloth(0x32343e))
      .tube([[x, .057, z], [e * .105, .446, z > 0 ? .116 : -.015], [e * .077, .811, -.003]],
        t => .061 + .026 * t, 6, false);
  }
  // Run the jacket outside the knees. Smooth across the shoulder so
  // the line of the collar doesn't continue around the upper arm.
  const hem = style === 7 ? .65 : .744 + .008 * (style % 3);
  const rings = [[hem, style === 7 ? .239 : .211, .163], [.869, .2, .15],
    [1.004, .174 + (style % 4) * .006, .127], [1.22, .193, .149], [1.318, .207, .133],
    [1.378, .173, .11], [1.433, .078, .065]];
  k.paint(coat).skin(rings.map(([y, w, d], row) => Array.from({ length: 10 }, (_, i): V3 => {
    const a = Math.PI * (.1 - i * .2), x = w * Math.cos(a);
    return [x, y + (row < 2 ? .012 * Math.sin(style + 3 * a) : x * side * .036),
      d * Math.sin(a) + .012 * Math.max(0, (row - 3) / 3)];
  })), { caps: true, dim: i => i === 0 ? .8 : i === 5 ? .93 : 1 });
  k.paint(style === 1 || style === 4 ? ink : cloth(0xd6c5a2)).cyl(.084, .033, 0, 1.416, .006, 7, .071);
  if (style === 4 || style === 7 || style === 1) {
    const trim = style === 4 ? ink : cloth(0xcdb98d);
    for (const e of [-1, 1]) k.paint(trim).tube([[e * .068, 1.409, .071], [e * .046, 1.335, .128],
      [0, 1.26, .155]], .014, 4, false);
  }
  for (const e of [-1, 1]) {
    const shoulder: V3 = [e * .167, 1.332, 0];
    k.paint(coat).ball(.079, .075, .084, ...shoulder, 5, 3);
    if (style < 4 && e === side) continue;
    const fold = style === 4 || style === 5;
    const elbow: V3 = [e * (fold ? .246 : .226), 1.076, pockets ? -.077 : fold ? .109 : .038];
    const wrist: V3 = fold ? [e * (turned ? -.044 : .031), e > 0 ? 1.188 : 1.127, .207]
      : pockets ? [e * .124, .935, .153] : [e * .215, .828, .106];
    k.paint(coat).tube([shoulder, elbow, wrist], t => .079 - t * .036, 6);
    if (fold) k.ball(.064, .066, .068, elbow[0], elbow[1], elbow[2], 5, 3);
    if (pockets) {
      // The knuckles disappear into a diagonal welt, not an empty sleeve.
      k.paint(face).tube([wrist, [e * .084, .87, .111]], .032, 5, false);
      k.paint(coat).tube([[e * .06, .927, .145], [e * .105, .889, .148], [e * .149, .856, .102]], .018, 4);
    } else {
      const hand: V3 = [wrist[0] - (fold ? e * .031 : 0), wrist[1] - (fold ? 0 : .047), wrist[2]];
      k.paint(face).ball(fold ? .073 : .035, fold ? .034 : .081, fold ? .037 : .034, ...hand, 5, 3);
      k.ball(.022, .032, .016, hand[0] - e * .011, hand[1] + (fold ? .026 : .014), hand[2] + .032, 4, 2);
    }
  }
  head(k, style, face);
  return k.build();
}

/** One arm, a grip around the bail and a paper shade with wire hoops.
 * The hinge at the shoulder is shared with the distant arm. */
export function paperLight(style: number) {
  const k = new Kit(2124, 'exact'), metal: Paint = { c: 0x4d3729, m: M.metal };
  k.paint(wool).tube([[0, -.012, 0], [0, .222, .204], [0, .41, .273]], t => .079 - .034 * t, 6);
  k.paint(skin(faces[style])).tube([[0, .399, .27], [0, .565, .308]], t => .045 - .011 * t, 6, false)
    .ball(.043, .05, .043, 0, .582, .31, 6, 4);
  // A small forward offset keeps the paper clear of the forearm.
  k.paint(metal).tube([[-.092, .522, .458], [-.075, .59, .419], [0, .584, .306],
    [.075, .59, .419], [.092, .522, .458]], .006, 4, false);
  k.paint({ c: 0xffba63, m: M.lamp, glow: .87 })
    .lathe([[.09, .259], [.116, .307], [.128, .402], [.112, .49], [.093, .524]], 9, 0, 0, .458);
  for (const y of [.251, .52]) k.paint(metal).cyl(.099, .013, 0, y, .458, 9);
  return k.build();
}
