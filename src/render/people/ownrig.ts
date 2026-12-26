// The joints of one of your own arms, by number.
/** A half joint turns half way, as in the figures. */
export const OWN = { up: 0, elb: 1, f0: 2, f1: 3, f2: 4, f3: 5, wr: 6, hand: 7, t1: 8, t1h: 9, t2: 10, t2h: 11, t3: 12 } as const;
/** First of a finger's six: half, bone, half, bone, half, bone. */
export const ownFinger = (f: number) => 13 + f * 6;
/** The last one is the shoulder itself. It stays on the body however far the hand has been sent, so a sleeve never comes to an end in the air. */
export const OWN_BACK = 37, OWN_BONES = 38;
