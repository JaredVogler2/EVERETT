// Every joint, in the order the matrices are written. A half joint turns half
// as far as the limb beyond it, which keeps elbows and knees from folding flat.
export const NAMES = [
  'hips', 'spine', 'chest', 'neck', 'head',
  'jaw', 'lidUL', 'lidUR', 'lidDL', 'lidDR', 'eyeL', 'eyeR', 'browL', 'browR', 'cornL', 'cornR', 'lipU',
  'clavL', 'shoL', 'armL', 'elbL', 'foreL', 'twiL', 'handL', 'th1L', 'th2L', 'in1L', 'in2L', 'fi1L', 'fi2L',
  'clavR', 'shoR', 'armR', 'elbR', 'foreR', 'twiR', 'handR', 'th1R', 'th2R', 'in1R', 'in2R', 'fi1R', 'fi2R',
  'hipL', 'legL', 'kneL', 'shinL', 'footL', 'toeL',
  'hipR', 'legR', 'kneR', 'shinR', 'footR', 'toeR',
  'hemF', 'hemB', 'tail', 'tail2', 'bag',
] as const;
export type BoneName = (typeof NAMES)[number];
export const B = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<BoneName, number>;
export const BONES = NAMES.length;
/** The same joint on the other side. */
export const ARM = { clav: 0, sho: 1, arm: 2, elb: 3, fore: 4, twi: 5, hand: 6, th1: 7, th2: 8, in1: 9, in2: 10, fi1: 11, fi2: 12 } as const;
export const LEG = { hip: 0, leg: 1, kne: 2, shin: 3, foot: 4, toe: 5 } as const;
export const armAt = (side: 'L' | 'R') => side === 'L' ? B.clavL : B.clavR;
export const legAt = (side: 'L' | 'R') => side === 'L' ? B.hipL : B.hipR;
/** Knuckles that have no say of their own: the skin has a full hand of them, and each follows the finger that the puppet does move. */
export const KNUCKLES = [
  'th3L', 'in3L', 'mi1L', 'mi2L', 'mi3L', 'ri1L', 'ri2L', 'ri3L', 'li1L', 'li2L', 'li3L',
  'th3R', 'in3R', 'mi1R', 'mi2R', 'mi3R', 'ri1R', 'ri2R', 'ri3R', 'li1R', 'li2R', 'li3R',
] as const;
export const KNUCKLE = { th3: 0, in3: 1, mi1: 2, mi2: 3, mi3: 4, ri1: 5, ri2: 6, ri3: 7, li1: 8, li2: 9, li3: 10 } as const;
/** The first knuckle of a hand, and how many matrices a skin needs in all. */
export const knuckleAt = (side: 'L' | 'R') => side === 'L' ? BONES : BONES + 11;
export const SKINNED = BONES + KNUCKLES.length;
