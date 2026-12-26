// Where every patch of skin goes on the one square that all skins share. The
// face gets as many texels as the source has, the back of the head and the
// parts that hide under clothes get few, and hands, feet, arms and legs lie on
// top of their mirror images.
export const MID = { head: .4832, hand: .5614, foot: .1947, socket: .0815, trunk: .3805 };
const HX = .155, KX = .42, HY = .76, KY = .45, SC = 1 / (2 * (HX + (.3345 - HX) * KX));
export const TOP = .376;
/** Boxes: where a patch comes from [u0, v0], where it goes [x0, y0], and how much larger or smaller. */
const BOX = { hand: [.570, .011, .004, .004, 1.58], neck: [.250, .795, .322, .168, 1.14], arm: [.500, .725, .322, .002, .98], leg: [.500, .138, .632, .178, .80], foot: [.198, .010, .632, .004, 1.0], socket: [.012, .547, .832, .258, 1.3], mouth: [.758, .012, .832, .148, .70] };
/** part: head (with the ears), socket (what lies behind the lids), mouth, hand, foot, arm, leg, neck. right: on the person's right, for the parts that are mirrored. */
export function place(part, u, v, right) {
  if (part === 'head') { const d = v - MID.head, a = Math.abs(d), x = Math.min(a, HX) + Math.max(0, a - HX) * KX, y = u > HY ? .994 - u : .994 - HY + (HY - u) * KY; return [.5 + Math.sign(d) * x * SC * .996, TOP + .004 + y * SC * .992]; }
  if (part === 'hand' && right) u = 2 * MID.hand - u; if (part === 'foot' && right) u = 2 * MID.foot - u; if (part === 'socket' && u > MID.socket) u = 2 * MID.socket - u; if ((part === 'arm' || part === 'leg') && u < MID.trunk) u = 2 * MID.trunk - u;
  const b = BOX[part]; return [b[2] + (u - b[0]) * b[4], b[3] + (v - b[1]) * b[4]];
}
