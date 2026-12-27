// What somebody has on, from the skin outward. A look says "a pea coat, blue,
// something cream under it"; this says which garments out of the wardrobe that
// is, what they are made of, and which lies over which.
import { clamp, mix } from './rig.ts';
import type { Look } from '../../core/cast.ts';
import type { Who } from './who.ts';

/** What a surface is made of. The shader knows these by number. */
export const STUFF = { skin: 0, eye: 1, teeth: 2, gum: 3, hair: 4, cap: 5, cotton: 6, denim: 7, wool: 8, knit: 9, leather: 10, coated: 11, metal: 12, glass: 13, straw: 14, plastic: 15 } as const;
export type Stuff = keyof typeof STUFF;
export const MARK = { none: 0, bands: 1, stripes: 2, name: 3, tape: 4, odd: 5 } as const;
/** The brown shop coat with GUS on its pocket is a coat of this color, whoever has it on. */
export const SHOP_COAT = 0x5e4b3b;
export interface Worn {
  name: string; /** what lies further out has the larger number */ layer: number; color: number; of: Stuff; /** the second color of the picture: buttons, soles, a band */ two: number; twoOf: Stuff;
  /** how worn and washed out, 0 new to 1 */ used: number; /** hangs in the wind, 0..1 */ loose: number;
  /** what is knitted, woven or sewn into it, and in which color */ mark?: { kind: keyof typeof MARK; ink: number; /** bands: where the lowest is, how far apart they are, how many. 0 at the hip, 1 at the shoulder */ at?: readonly [number, number, number] };
}

const lum = (c: number) => ((c >> 16 & 255) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11) / 255;
export const tone = (c: number, k: number): number => { let o = 0; for (const s of [16, 8, 0]) o |= Math.max(0, Math.min(255, Math.round((c >> s & 255) * k))) << s; return o >>> 0; };
export const blendHex = (a: number, b: number, t: number): number => { let o = 0; for (const s of [16, 8, 0]) o |= Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return o >>> 0; };
const BONE = 0xcfc3a8, HORN = 0x2b2320, BRASS = 0xb08d48, STEEL = 0x8d9296, RUBBER = 0x25211e, GUM = 0xb39a74;
/** Buttons that can be told from the cloth they are on. */
const button = (cloth: number) => lum(cloth) > .5 ? 0x8a7a63 : lum(cloth) > .28 ? HORN : 0x14161a;

export function dressed(look: Look, who: Who, age: number): Worn[] {
  const out: Worn[] = [], she = who.fem > .5, kid = age < 13, r = (n: number) => who.rnd(700 + n), used = (n: number, lo = .15, hi = .75) => lo + (hi - lo) * r(n), under = look.underC ?? (lum(look.topC) > .45 ? tone(look.topC, .62) : 0xd9d0bd), add = (name: string, layer: number, color: number, of: Stuff, o: Partial<Worn> = {}) => { out.push({ name, layer, color, of, two: button(color), twoOf: 'plastic', used: .35, loose: 0, ...o }); };
  const skirted = look.legs === 'skirt' || look.top === 'dress', wool = (c: number): Stuff => { void c; return 'wool'; }, worky = look.feet === 'boots' || look.feet === 'wellies' || look.feet === 'trainers';
  // ---- on the feet
  switch (look.feet) {
    case 'socks': add('socks', 1, look.feetC, 'knit', { two: tone(look.feetC, .7), twoOf: 'knit', used: .5 }); break;
    case 'boots': add('boots', 2.6, look.feetC, 'leather', { two: tone(look.feetC, .45), twoOf: 'coated', used: used(1, .4, .9) }); break;
    case 'shoes': if (she && skirted && !kid) add('flats', 2.6, look.feetC, 'leather', { used: used(1) }); else add('shoes', 2.6, look.feetC, 'leather', { two: RUBBER, twoOf: 'coated', used: used(1, .2, .7) }); break;
    case 'trainers': add('trainers', 2.6, look.feetC, 'cotton', { two: lum(look.feetC) > .6 ? 0xb9b2a4 : 0xc9c2b4, twoOf: 'coated', used: used(1, .3, .8) }); break;
    case 'wellies': add('wellies', 3.5, look.feetC, 'coated', { two: tone(look.feetC, lum(look.feetC) > .35 ? .45 : 1.5), twoOf: 'coated', used: used(1) }); break;
    default: break;
  }
  if (who.id === 2) add('socks', 1, 0x6f7d5b, 'knit', { used: .6, mark: { kind: 'odd', ink: 0x8a8f94 } }); // one green, one gray
  // ---- on the legs
  const whole = look.top === 'coverall' || look.legs === 'coverall', legsC = whole ? look.topC : look.top === 'dress' ? look.topC : look.legsC;
  // A skirt can catch the wind only until it meets a calf. The vertex
  // displacement scales with the square of this weight.
  if (skirted) add('skirt', 3, legsC, look.top === 'dress' ? 'cotton' : wool(legsC), { loose: kid ? .23 : .32, used: used(2) });
  else if (look.legs === 'jeans') add('jeans', 3, legsC, 'denim', { two: 0x4a3322, twoOf: 'leather', used: used(2, .35, .95) });
  else if (look.legs === 'shorts') add('shorts', 3, legsC, 'cotton', { loose: .25, used: used(2) });
  else add('trousers', 3, legsC, look.legs === 'pyjamas' || whole ? 'cotton' : who.rnd(77) < .5 ? 'wool' : 'cotton', { ...(look.legs === 'pyjamas' && { mark: { kind: 'stripes', ink: lum(legsC) > .5 ? tone(legsC, .66) : blendHex(legsC, 0xf3ead6, .62) } }), loose: look.legs === 'pyjamas' ? .3 : .08, used: used(2, whole ? .5 : .2, whole ? .95 : .7) });
  // ---- and above. A shirt that shows only its collar is still a whole shirt: what cannot be seen is taken away later.
  const shirt = (c: number, layer = 2, o: Partial<Worn> = {}) => she && !worky ? add('blouse', layer, c, 'cotton', { loose: .06, ...o }) : add('shirt', layer, c, 'cotton', { loose: .05, two: lum(c) > .5 ? BONE : 0xb8ac93, ...o });
  const lighter = (c: number) => lum(c) > .42 ? tone(c, .42) : blendHex(c, 0xeadfc8, .72);
  const jumper = (c: number, layer = 2) => { const n = Math.floor(r(16) * 4), on = layer === 4 && (who.id > 0 && who.id < 64 ? [13, 15, 22, 32].includes(who.id) : r(15) < .42); add('jumper', layer, c, 'knit', { used: used(4), ...(on && { mark: { kind: 'bands', ink: lighter(c), at: ([[.52, .085, 1], [.44, .095, 2], [.36, .10, 3], [.40, .055, 3]] as const)[n] } }) }); };
  const tucked = look.legs === 'skirt' || age > 44 || look.feet === 'shoes';
  switch (look.top) {
    case 'shirt': if (look.underC !== undefined && !she) add('longtee', 1.5, look.underC, 'cotton'); shirt(look.topC, tucked ? 2 : 4, { used: used(3) }); break;
    case 'tee': add('tee', tucked ? 2 : 4, look.topC, 'cotton', { ...((who.id === 6 || (who.id < 1 || who.id > 63) && r(15) < .34) && { mark: { kind: 'bands', ink: lum(look.topC) > .5 ? 0x33475c : 0xe9e0cc, at: [.06, .078, 12] } }), loose: .1, used: used(3, .3, .9) }); break;
    case 'coverall': add('longtee', 1.5, under, 'cotton'); add('shirt', 2, look.topC, 'cotton', { two: STEEL, twoOf: 'metal', used: used(2, .5, .95) }); break;
    case 'jumper': jumper(look.topC, 4); break;
    case 'cardigan': shirt(under); add('cardigan', 5, look.topC, 'knit', { two: button(look.topC), used: used(3) }); break;
    case 'jacket': if (look.hat === 'driver') { shirt(under); add('uniform', 5, look.topC, 'wool', { two: BRASS, twoOf: 'metal', used: used(3, .1, .4) }); break; }
      if (look.topC === SHOP_COAT) { shirt(under); add('jacket', 5, look.topC, 'cotton', { two: STEEL, twoOf: 'metal', used: .9, mark: { kind: 'name', ink: 0x24344f } }); break; }
      if (worky) { if (r(5) < .4 || look.underC === undefined) add('longtee', 2, under, 'cotton'); else shirt(under); add('jacket', 5, look.topC, lum(look.topC) < .17 && r(6) < .8 ? 'leather' : 'cotton', { two: STEEL, twoOf: 'metal', used: used(3, .3, .9) }); } else { shirt(under); add('suit', 5, look.topC, 'wool', { used: used(3, .1, .5) }); } break;
    case 'peacoat': jumper(under); add('peacoat', 5, look.topC, 'wool', { two: 0x11151b, loose: .12, used: used(3, .3, .8) }); break;
    case 'dress': add('blouse', 4, look.topC, 'cotton', { loose: .06, two: BONE, used: used(3) }); break;
    case 'apron': if (she) add('blouse', 2, under, 'cotton', { used: .4 }); else shirt(under); add('apron', 6, look.topC, 'cotton', { loose: .3, used: used(3, .5, .95) }); break;
    case 'vest': shirt(under); if (worky) add('fieldvest', 5, look.topC, 'cotton', { mark: { kind: 'tape', ink: 0xaeb3b0 }, two: STEEL, twoOf: 'metal', used: used(3, .4, .9) }); else add('waistcoat', 5, look.topC, 'wool', { used: used(3, .1, .5) }); break;
    case 'raincoat': if (r(5) < .55) jumper(under); else shirt(under); add('raincoat', 5, look.topC, 'coated', { two: HORN, twoOf: 'plastic', loose: .22, used: used(3, .2, .7) }); break;
    case 'nightshirt': add('nightshirt', 4, look.topC, 'cotton', { loose: .45, used: .6 }); break;
  }
  if (look.scarfC !== undefined) add('scarf', 7, look.scarfC, 'knit', { loose: .2, used: .4 });
  // ---- carried on the shoulder
  if (look.bag) { const c = [0x5b4433, 0x6a5a44, 0x3f4a44, 0x59584f][Math.floor(r(8) * 4)]; if (look.bag === 'satchel') add('satchel', 8, c, r(9) < .5 ? 'leather' : 'cotton', { two: BRASS, twoOf: 'metal', used: .6 }); else if (look.bag === 'tote') add('tote', 8, blendHex(c, 0xcabb9c, .7), 'cotton', { used: .6 }); else if (look.bag === 'tool') add('toolbag', 8, blendHex(c, 0x4a4438, .5), 'cotton', { two: 0x8a5a2e, twoOf: 'plastic', used: .9 }); else add('case', 8, 0x2a2522, 'leather', { two: BRASS, twoOf: 'metal', used: .7 }); }
  // ---- on the head
  if (look.hat) { const c = look.hatC ?? 0x4b4237; if (look.hat === 'beanie') add('beanie', 9, c, 'knit'); else if (look.hat === 'bandana') add('bandana', 9, c, 'cotton', { two: 0xe6dcc6, twoOf: 'cotton', used: .6 }); else if (look.hat === 'sunhat') add('sunhat', 9, c, 'straw', { two: 0x4a3b33, twoOf: 'cotton' }); else if (look.hat === 'driver') add('driver', 9, c, 'wool', { two: BRASS, twoOf: 'metal' }); else add('cap', 9, c, 'wool', { two: tone(c, .55), twoOf: 'leather', used: .7 }); }
  if (look.glasses) { const wire = who.fem > .5 ? r(10) < .55 : r(10) < .4; add(who.id === 10 || !who.id && r(11) < .45 ? 'round' : 'square', 10, wire ? 0x8a7b62 : [0x2a211d, 0x3a2a22, 0x22262c][Math.floor(r(12) * 3)], wire ? 'metal' : 'plastic', { two: 0xffffff, twoOf: 'glass', used: .2 }); }
  if (look.earrings) add('earrings', 10, r(13) < .6 ? 0xb99a5a : 0xa8adb2, 'metal');
  void GUM; return out.sort((a, b) => a.layer - b.layer);
}
/** Garments that lie outside this one, even if they were put on first. */
export const outside = (a: Worn, b: Worn): boolean => b.layer > a.layer && b.layer < 9;
/** Which head of hair, beard and brows. */
export function hairOf(look: Look, who: Who, age: number): { scalp: string | null; beard: string | null; brow: string; thick: number; full: number } {
  const old = age > 54, she = who.fem > .5, dark = lum(look.skin) < .47, style = look.style, scalp = style === 'bald' ? null : style === 'short' ? she ? 'pixie' : old || who.rnd(90) < .35 ? 'swept' : 'short' : style === 'curls' ? dark ? 'afro' : 'curls' : style;
  const beard = look.beard === 'full' ? age > 57 && who.rnd(92) < .45 ? 'long_beard' : 'full' : look.beard === 'moustache' ? 'moustache' : look.beard === 'goatee' ? 'goatee' : null, b = who.face.brow ?? 0;
  return { scalp, beard, full: /* tight coils are worn at every length */ scalp === 'afro' ? she ? mix(.60, 1.08, who.rnd(91)) : mix(.30, .82, who.rnd(91)) : 1, brow: b > .5 && !she && age > 12 ? 'brow2' : age < 11 ? 'brow3' : she && b < .25 ? 'brow3' : 'brow1', thick: (she ? .74 : b > .5 ? .66 : .86) * (1 + b * .22) * (age < 13 ? mix(.52, .74, clamp((age - 3) / 10, 0, 1)) / (she || age < 11 ? .86 : 1) : age < 20 ? .9 : 1) };
}
/** Files somebody needs before they can be shaped. */
export const pieces = (look: Look, who: Who, age: number): string[] => dressed(look, who, age).map(w => w.name);
