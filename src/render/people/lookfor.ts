// What everybody else in town looks like. Each draw is keyed by who and what
// for, so a neighbour keeps their nose for life, changes their coat every few
// years, and goes grey when it is their time to.
import type { Look, Pronoun } from '../../core/cast.ts';
import { roll } from '../../core/dice.ts';
import { blend, clamp, rgb, type RGB } from './clay.ts';

type Odds<T> = readonly (readonly [T, number])[];
const hexOf = (c: RGB): number => c.reduce((n, v) => n * 256 + Math.round(clamp(v) * 255), 0);
const SKINS = [0xe3bca3, 0xe0b396, 0xd9ad8f, 0xd6a583, 0xd2a07c, 0xc79273, 0xbf8a66, 0xb8835f, 0xa9744f, 0x9c6a48, 0x8a5a3e, 0x7c5139, 0x6f4630, 0x5e3b29, 0x4e3123];
/** Hair that goes with fair, middling and dark skin. */
const HAIRS: readonly (readonly number[])[] = [[0x5a3a26, 0x4c3222, 0x7a5233, 0xa67c43, 0xb08a55, 0x3a2a20, 0x8a3f26, 0x2b211d], [0x35281f, 0x2a1d17, 0x231a17, 0x4c3222, 0x1f1b1a, 0x5a3a26], [0x1d1613, 0x18120f, 0x201815, 0x2a1f1a]];
/** The dyes of a cold harbour town: wool, waxed cotton, washed-out denim. */
const TOPS = [0x27384c, 0x24464a, 0x3d6a6a, 0x4d6238, 0x5d6a55, 0x7a2f24, 0x8a5a2e, 0xb9862e, 0x6d5a72, 0x37598c, 0x4b4237, 0x7f9fb0, 0xb06a5c, 0xcbbd9c, 0x4a5550, 0x8d9aa0, 0x5b4434, 0x7f7a5a, 0x31414f, 0x7d8c6f];
const COATS = [0x27384c, 0x1c2c40, 0x4b4237, 0x5d6a55, 0x3b4f63, 0x5b4434, 0x2b2422, 0x6d5a72, 0x7f7a5a, 0x8a5a2e, 0x24464a], RAIN = [0xb9862e, 0x7f7a5a, 0x31414f, 0x24464a, 0x6d5a72, 0x5d6a55], WORK = [0x556a72, 0x3b4553, 0x6b6250, 0x4d5b4a, 0x8f7a4e];
const UNDER = [0xe2d8c3, 0xd8cfb6, 0xe8e1d2, 0xc9b48a, 0xd9cdb2, 0xb6c0c0, 0xcfc5ae, 0xa9b3a0], DARK = [0x3a3b40, 0x2f3338, 0x4a4640, 0x45423c, 0x515a63, 0x3f4147, 0x4f4b44, 0x6b6250], DENIM = [0x34465e, 0x3d4c63, 0x2f3a4a, 0x3b4553, 0x4a5b73, 0x26282d], HIDE = [0x2f241d, 0x3b2c22, 0x25211f, 0x4a3328, 0x5b4033, 0x1f1c1b, 0x5a3a24], RUBBER = [0x2b3a34, 0x3a4a42, 0x31414f, 0xb9862e, 0x24302a], CANVAS = [0xcfc8ba, 0x8b8b86, 0x51545a, 0xe2ddd2, 0x3d6a6a, 0x7a2f24];

/** Give the pronoun if you know it, and a number shared by a family to let them take after each other. */
export function lookFor(id: number, age: number, seed: number, pron?: Pronoun, kin?: number): Look {
  const r = (what: string, n = 0) => roll(1 << 20, seed, what, id, n) / (1 << 20), chance = (p: number, what: string, n = 0) => r(what, n) < p, of = <T>(list: readonly T[], what: string, n = 0): T => list[Math.floor(r(what, n) * list.length)], odds = <T>(list: Odds<T>, what: string, n = 0): T => { let sum = 0; for (const [, w] of list) sum += Math.max(0, w); let x = r(what, n) * sum; for (const [v, w] of list) { x -= Math.max(0, w); if (x < 0) return v; } return list[0][0]; };
  // ---- what they were born with
  const said = r('pron'), she = pron ? pron === 'she' || pron === 'they' && said < 0.5 : said < 0.5, home = kin === undefined ? null : (what: string) => roll(1 << 20, kin, what) / (1 << 20), tone = home ? clamp(home('kin tone') * 0.94 + (r('tone') - 0.5) * 0.12, 0, 0.999) : r('tone'), at = tone * (SKINS.length - 1), i = Math.floor(at), skin = blend(rgb(SKINS[i]), rgb(SKINS[Math.min(SKINS.length - 1, i + 1)]), at - i), pool = HAIRS[at < 5 ? 0 : at < 9 ? 1 : 2], natural = rgb(home && r('takes after') < 0.8 ? pool[Math.floor(home('kin hair') * pool.length)] : of(pool, 'hair'));
  const bell = (what: string) => (r(what, 1) + r(what, 2) + r(what, 3)) / 1.5 - 1, h = (she ? 1.645 : 1.765) + bell('height') * 0.13 - clamp((age - 66) / 20) * 0.02, build = clamp(0.44 + bell('build') * 0.4 + (she ? -0.02 : 0.04) + clamp((age - 28) / 30) * 0.10 - clamp((age - 72) / 14) * 0.12, 0.16, 0.92), kid = age < 13, teen = age >= 13 && age < 20, old = age >= 62;
  // ---- what the years have done
  const from = 38 + r('grey') * 24, grey = clamp((age - from) / 20), ash: RGB = blend(rgb(0x8f8983), rgb(0xe0dcd4), clamp((age - from - 12) / 26)), hair = blend(natural, ash, grey * (0.72 + 0.28 * clamp((age - 70) / 10))), dark = at >= 8, thins = !she && r('thins') < 0.52, gone = 34 + r('gone') * 30;
  let style: Look['style'];
  if (thins && age > gone) style = age > gone + 9 && chance(0.55, 'bald') ? 'bald' : 'thin';
  else if (she) style = odds<Look['style']>(kid ? [['bob', 4], ['long', 3], ['braid', 4], ['puffs', dark ? 6 : 1.5], ['curls', 2], ['short', 1], ['bun', 1]] : old ? [['bob', 4], ['short', 5], ['bun', 5], ['curls', 4], ['braid', 1], ['locs', dark ? 1.5 : 0]] : [['bob', 4], ['long', 5], ['braid', 3], ['bun', 4], ['curls', 3], ['short', 2.5], ['crop', 1], ['locs', dark ? 3 : 0], ['puffs', dark && age < 30 ? 1.5 : 0]], 'style', Math.floor((age + r('style', 9) * 14) / 14));
  else style = odds<Look['style']>(kid ? [['crop', 3], ['short', 5], ['curls', 3], ['locs', dark ? 1.5 : 0]] : [['crop', 5], ['short', 6], ['curls', 2.5], ['locs', dark && age < 60 ? 2.5 : 0], ['long', age < 40 ? 0.5 : 0]], 'style', Math.floor((age + r('style', 9) * 20) / 20));
  // ---- what is in the wardrobe, these few years
  const y = Math.floor((age + r('wardrobe', 9) * 5) / 5), wear = <T>(list: Odds<T>, what: string) => odds(list, what, y), top = wear<Look['top']>(age < 5 ? [['jumper', 5], ['tee', 2], ['coverall', 3], ['raincoat', 3], ['dress', she ? 2.5 : 0]] : kid ? [['jumper', 5], ['tee', 4], ['jacket', 2], ['raincoat', 2.5], ['shirt', 2], ['cardigan', she ? 2 : 0.5], ['dress', she ? 3 : 0]] : teen ? [['jacket', 4], ['jumper', 4], ['tee', 3.5], ['shirt', 2], ['cardigan', she ? 1.5 : 0.3], ['dress', she ? 1.5 : 0], ['peacoat', 1]]
    : she ? [['cardigan', old ? 6 : 3.5], ['jumper', 4], ['jacket', old ? 1.5 : 4], ['shirt', 3], ['dress', 3], ['peacoat', 2.5], ['raincoat', 2.5], ['coverall', age < 60 ? 1.2 : 0], ['tee', age < 40 ? 1.5 : 0], ['vest', 0.7]] : [['shirt', 4], ['jumper', 5], ['jacket', 4], ['peacoat', 2.5], ['vest', old ? 3 : 1.6], ['cardigan', old ? 4 : 0.8], ['raincoat', 2.5], ['coverall', age < 66 ? 2.2 : 0.4], ['tee', age < 40 ? 1.8 : 0]], 'top');
  const coat = top === 'peacoat' || top === 'raincoat' || top === 'jacket', topC = of(top === 'coverall' ? WORK : top === 'raincoat' ? RAIN : coat || top === 'vest' ? COATS : top === 'tee' || top === 'shirt' ? [...TOPS, ...UNDER.slice(0, 6)] : TOPS, 'topC', y);
  const legs: Look['legs'] = top === 'coverall' ? 'coverall' : top === 'dress' ? 'skirt' : wear<Look['legs']>([['trousers', old ? 6 : kid ? 2.5 : 4], ['jeans', old ? 1 : kid ? 3 : 4], ['skirt', she ? old ? 4 : 2 : 0], ['shorts', coat ? 0 : kid ? 2.5 : top === 'tee' && age < 50 ? 1 : 0]], 'legs'), legsC = top === 'coverall' || top === 'dress' ? topC : of(legs === 'jeans' ? DENIM : DARK, 'legsC', y);
  const feet: Look['feet'] = wear<Look['feet']>([['shoes', old ? 7 : kid ? 2 : 3.5], ['boots', top === 'coverall' ? 9 : old ? 2 : kid ? 1.5 : 4], ['trainers', legs === 'skirt' ? 0.8 : top === 'coverall' ? 0 : old ? 0.4 : age < 35 ? 5 : 2], ['wellies', top === 'raincoat' ? 4 : top === 'jumper' ? 1.8 : top === 'dress' ? 0.2 : 0.6]], 'feet'), feetC = of(feet === 'trainers' ? CANVAS : feet === 'wellies' ? RUBBER : HIDE, 'feetC', y);
  const look: Look = { h: Math.round(h * 100) / 100, build: Math.round(build * 100) / 100, skin: hexOf(skin), hair: hexOf(hair), style, top, topC, legs, legsC, feet, feetC };
  if (top !== 'tee' && top !== 'jumper' && top !== 'dress') { const lum = (c: number) => rgb(c).reduce((a, v) => a + v, 0), L = lum(topC), pick = of([...UNDER, 0x7f9fb0, 0x8f8c84, 0x5d6a55, 0xb06a5c], 'underC', y); look.underC = Math.abs(lum(pick) - L) < 0.35 ? UNDER[0] : pick; }
  // One thing on the head at most, and only what goes with the rest.
  const out = coat || top === 'jumper', hat = odds<Look['hat'] | null>([[null, 10], ['beanie', out && !old ? 3 : out ? 1 : 0], ['cap', she ? 0.6 : coat || top === 'coverall' || top === 'vest' ? 2.6 : 0.9], ['sunhat', she && !out && !kid && (top === 'dress' || top === 'shirt') ? 1.2 : 0], ['bandana', !kid && (top === 'coverall' || top === 'shirt') ? 0.8 : 0]], 'hat', y);
  if (hat && !(hat === 'beanie' && (style === 'bun' || style === 'puffs' || style === 'locs'))) { look.hat = hat; look.hatC = hat === 'sunhat' ? 0xcbbd9c : of(hat === 'cap' ? [...COATS, 0x5b5348, 0x7a2f24] : [0x7a2f24, 0xb9862e, 0x27384c, 0x4b4237, 0x24464a, 0x6d5a72, 0x8d9aa0], 'hatC', y); }
  if (chance(age < 13 ? 0.10 : age < 42 ? 0.16 : age < 60 ? 0.34 : 0.52, 'glasses', age < 42 ? 0 : 1)) look.glasses = true;
  if (!she && age > 19 && chance(clamp((age - 18) / 14) * 0.62, 'beard')) look.beard = odds<NonNullable<Look['beard']>>([['stubble', old ? 1 : 4], ['full', 4], ['moustache', age > 34 ? 2 : 0.5], ['goatee', 0.9]], 'beard', 1);
  if (she && age > 15 && chance(0.38, 'earrings')) look.earrings = true;
  if (coat && top !== 'raincoat' && age > 4 && chance(0.26, 'scarf', y)) { const c = of([0xb9862e, 0x7a2f24, 0x7f9fb0, 0xcbbd9c, 0x5d6a55, 0x6d5a72], 'scarfC', y); if (c !== topC) look.scarfC = c; }
  if (age > 6 && chance(kid ? 0.3 : 0.24, 'bag', y)) look.bag = odds<NonNullable<Look['bag']>>([['satchel', kid || teen ? 6 : 3], ['tote', she && !kid ? 4 : kid ? 0 : 1], ['tool', top === 'coverall' ? 6 : kid ? 0 : 0.5], ['case', teen ? 1.4 : kid ? 0 : 0.4]], 'bagkind', y);
  return look;
}
