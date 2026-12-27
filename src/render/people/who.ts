// Who a look belongs to. A principal is recognised by the look itself; anyone
// else gets a plausible bone structure from their own keyed draws.
import { CAST, type Look, type Pronoun } from '../../core/cast.ts';
import { roll } from '../../core/dice.ts';
import { clamp, luma, rgb } from './clay.ts';
import type { Cut } from './face.ts';

export interface Who { id: number; fem: number; round: number; temper: [number, number, number, number, number]; face: Cut; /** jaw, eyes, mouth, brows: how far from even, -1..1 */ odd: [number, number, number, number]; iris: number; seed: number; rnd: (n: number) => number }
// A coat or a pair of shoes can change mid-scene, including while the
// model shop is fitting the new clothes. Only use features that stay.
const features = ({ h, build, skin, hair, style, beard }: Look) =>
  JSON.stringify([h, build, skin, hair, style, beard]);
const known = new Map(CAST.map(p => [features(p.look), p]));
export const principal = (look: Look) => known.get(features(look));

/** How soft each principal is, whatever their build: 0 all sinew, 1 all cushion. */
const SOFT: Record<number, number> = { 1: .42, 2: .12, 3: .28, 4: .4, 5: .34, 6: .2, 7: .75, 8: .2, 9: .16, 10: .3, 11: .04, 12: .14, 13: .2, 14: .62, 15: .55, 16: .74, 17: .12, 18: .42, 19: .42, 20: .1, 21: .95, 22: .08, 23: .4, 24: .16, 25: .18, 26: .26, 27: .82, 28: .22, 29: .6, 30: .34, 31: .4, 32: .4, 33: .4, 34: .55, 35: .24, 36: .66, 37: .5, 38: .24 };

/** Thirty-eight faces, as they would be described to somebody carving them. */
const FACES: Record<number, Cut> = {
  1: { nose: .3, hump: .4, jaw: .3, chin: .2, cheek: .45, bone: .4, ridge: .2, lid: .3, lines: .5, mouth: .2, smile: -.1, brow: .2 }, 2: { nose: .5, long: .5, hump: .5, jaw: -.4, face: .3, brow: .6, eyes: .3, mouth: .2, ears: .4, jug: .5 },
  3: { nose: .1, wings: .2, jaw: .3, chin: .3, gap: .2, smile: .4, ears: .2, brow: .2, tilt: .3 }, 4: { eyes: .5, nose: -.2, tip: .4, ears: .2, smile: .2, arch: .3, gap: .2 },
  5: { long: .3, bone: .6, jaw: -.2, brow: .3, arch: .5, lips: .3, slant: .4, mouth: .1, tilt: -.2 }, 6: { ears: .9, jug: 1, gap: .3, nose: .2, tip: .3, smile: .7, mouth: .4, cheek: -.2 },
  7: { cheek: .6, eyes: .3, smile: .3, nose: -.2, tip: .4, ears: .3 }, 8: { nose: .2, wings: .4, bone: .7, jaw: .1, lips: .5, eyes: .2, slant: .3, arch: .3, smile: .2, face: .2 },
  9: { nose: .3, wings: .6, jaw: .6, chin: .2, cheek: .4, lips: .5, lid: .3, brow: .3, mouth: .4, smile: .3 }, 10: { nose: -.2, hump: .2, jaw: -.3, chin: .5, cheek: -.3, eyes: .3, brow: -.2, mouth: .3, smile: .6, lines: .4, ears: .4 },
  11: { nose: .7, long: .7, hump: .7, face: .6, jaw: -.3, lid: .5, bags: .4, ears: .5, brow: .5, tilt: .6 }, 12: { nose: .1, wings: .5, jaw: .4, chin: .3, lips: .4, smile: .5, eyes: .1, brow: .3, mouth: .4 },
  13: { eyes: .4, brow: .3, long: .2, jaw: -.3, slant: .3, ears: .1, tilt: -.3, lips: .1, face: .2 }, 14: { nose: .8, wings: .7, jaw: .8, chin: .2, cheek: .5, ridge: .6, brow: .7, tilt: -.5, lid: .3, gap: -.1, ears: .3, smile: -.4 },
  15: { nose: .2, tip: .6, hump: -.6, jaw: .1, cheek: .4, gap: .4, ears: .7, jug: .8, smile: .6, rose: .8, brow: -.2, chin: -.3 }, 16: { cheek: .7, nose: .1, tip: .3, wings: .2, smile: .6, rose: .6, eyes: .2, jaw: .1, chin: -.3, tilt: .3, brow: -.2 },
  17: { face: .5, nose: .4, long: .4, wings: .3, bone: .4, brow: .6, lid: .3, bags: .4, tilt: .2, ears: .3, cheek: -.4 }, 18: { nose: .5, hump: .6, jaw: .4, brow: .9, ridge: .4, gap: .1, cheek: .2, lid: .2, mouth: .2, smile: .2, ears: .2 },
  19: { nose: .3, long: .5, hump: .6, jaw: -.4, chin: .2, bone: .8, lid: .4, arch: .9, lips: -.2, face: .3, cheek: -.4, smile: .1 }, 20: { jaw: -.2, chin: .1, nose: -.2, tip: .2, bone: .5, eyes: .3, slant: .5, brow: .3, lips: .4, mouth: -.2, smile: -.1, ears: .2 },
  21: { cheek: .9, nose: .2, wings: .6, jaw: .4, chin: -.1, lips: .4, smile: .8, eyes: .1, bags: .2, rose: .5, arch: .4, mouth: .5 }, 22: { face: .7, long: .6, nose: .4, jaw: -.6, chin: .1, ears: .8, jug: .9, gap: -.1, eyes: .3, lips: .2, tilt: .7, cheek: -.3, mouth: -.1 },
  23: { eyes: .4, cheek: .3, nose: -.1, wings: .4, lips: .5, jaw: -.1, smile: .3, bags: .4, arch: .3, tilt: .4 }, 24: { nose: .5, wings: .6, long: .3, ears: .8, jug: .3, bags: .5, lines: .7, jaw: .2, cheek: -.5, brow: .6, tilt: .5, smile: .3, chin: .2 },
  25: { eyes: .4, brow: .5, arch: .3, nose: .1, long: .2, lips: .4, jaw: -.3, chin: -.1, gap: .1, smile: .1 }, 26: { face: .3, nose: .1, long: .2, hump: .2, jaw: -.3, bone: .4, lid: .2, lips: -.1, mouth: .1, brow: -.1, smile: -.2, tilt: .2 },
  27: { nose: 1, wings: .7, cheek: .6, jaw: .6, ears: .5, ridge: .4, brow: .9, smile: .5, rose: .9, skull: .3, gap: -.1 }, 28: { nose: .4, wings: .8, jaw: .7, chin: .4, bone: .4, ridge: .5, lid: .4, lips: .4, mouth: .3, smile: -.3, tilt: -.3, face: .2 },
  29: { cheek: .4, nose: .1, wings: .5, lips: .6, mouth: .5, smile: .7, eyes: .3, arch: .7, jaw: .1 }, 30: { slant: .2, nose: -.2, hump: -.3, tip: .4, cheek: .2, lips: .4, eyes: .3, jaw: -.2, chin: .2, rose: .5, arch: .4, smile: .2 },
  31: { jaw: .8, nose: .4, hump: -.2, wings: .5, ridge: .6, brow: .8, gap: .2, cheek: .3, lid: .2, ears: .1 }, 32: { face: .1, nose: .2, hump: .3, jaw: .1, bone: .3, lips: .2, eyes: .1, brow: .3, smile: .3, chin: .3, ears: .2 },
  33: { face: .5, long: .4, nose: .4, hump: .8, jaw: .2, chin: .7, cheek: -.3, lid: .3, brow: .1, lips: -.3, mouth: .2, smile: -.1, ridge: .3 }, 34: { nose: -.1, tip: .4, cheek: .3, jaw: -.1, eyes: .4, smile: .4, chin: -.2, gap: .1, arch: .5, ears: .2, rose: .5 },
  35: { bone: .5, jaw: -.3, nose: -.1, wings: .1, slant: .5, lips: .1, lid: .4, brow: .1, smile: .3, hump: -.3 }, 36: { nose: .6, wings: .4, tip: -.2, cheek: .4, jaw: .5, chin: -.1, ears: .6, bags: .5, brow: .4, smile: .2, lines: .3, tilt: .4 },
  37: { nose: .5, hump: .4, jaw: .4, cheek: .2, ridge: .5, brow: 1, lid: .4, ears: .3, smile: .1, rose: .6 }, 38: { face: .3, nose: .2, wings: .6, jaw: .3, chin: .2, lips: .5, mouth: .5, smile: .8, ears: .3, eyes: .2, bone: .3, arch: .2 },
};
/** The same words for somebody known by number. */
export const cutOf = (id: number): Cut => FACES[id] ?? {};
export const softOf = (id: number): number => SOFT[id] ?? 0.35;
const WORDS = ['nose', 'long', 'hump', 'tip', 'wings', 'jaw', 'chin', 'face', 'cheek', 'bone', 'ridge', 'skull', 'brow', 'arch', 'tilt', 'eyes', 'gap', 'slant', 'lid', 'bags', 'mouth', 'lips', 'smile', 'ears', 'jug', 'rose', 'lines'] as const;
/** Nobody is ordinary all over: a little of everything, and two things people would mention. */
function anyone(rnd: (n: number) => number): Cut { const c: Cut = {}; WORDS.forEach((w, i) => { c[w] = (rnd(200 + i) + rnd(240 + i) - 1) * 0.7; }); for (const n of [280, 284]) { const w = WORDS[Math.floor(rnd(n) * 26)], up = w === 'gap' || w === 'slant' || w === 'tilt' ? 0.5 : 0.85; c[w] = (rnd(n + 1) < 0.62 ? 1 : -1) * up; } c.smile = (c.smile ?? 0) + 0.15; return c; }

export function whoIs(look: Look, age: number, seed: number, pron?: Pronoun, temper?: readonly number[]): Who {
  const p = principal(look), key = p ? p.id : seed, rnd = (n: number) => roll(100000, key, 'figure', n, 0) / 100000;
  const womanly = look.top === 'dress' || look.legs === 'skirt' || ['bob', 'long', 'braid', 'bun', 'puffs'].includes(look.style), manly = !!look.beard || look.style === 'thin' || look.style === 'bald';
  const says = pron ?? p?.pron, fem = says === 'she' ? 1 : says === 'he' ? 0 : says === 'they' ? 0.5 : manly ? 0 : womanly ? 1 : rnd(1) < 0.5 ? 1 : 0;
  const t = temper ?? p?.temper, mood = t ? [t[0], t[1], t[2], t[3], t[4]] as Who['temper'] : [0, 1, 2, 3, 4].map(i => 1 + Math.floor(rnd(10 + i) * 8)) as unknown as Who['temper'];
  const L = luma(rgb(look.skin)), H = luma(rgb(look.hair)), r = rnd(2), iris = L < 0.5 ? [0x2c1a12, 0x35200f, 0x251712][Math.floor(r * 3)] : L < 0.66 ? [0x3c2415, 0x4a3018, 0x2f1d14, 0x54421f][Math.floor(r * 4)] : [0x4a3220, 0x5a4a2a, 0x4c5a5c, 0x46584a, 0x3b5468][Math.floor(r * (H > 0.3 ? 5 : 3))];
  const soft = p ? SOFT[p.id] ?? 0.35 : clamp(look.build * 0.85 - 0.12 + (rnd(3) - 0.5) * 0.6 + clamp((age - 35) / 80) * 0.3 + (age < 6 ? 0.3 : 0), 0.03, 0.95);
  return { id: p ? p.id : 0, fem, round: soft, temper: mood, face: p ? FACES[p.id] ?? {} : anyone(rnd), odd: [0, 1, 2, 3].map(i => (rnd(20 + i) + rnd(26 + i) - 1) * 0.9) as Who['odd'], iris, seed: key, rnd };
}
