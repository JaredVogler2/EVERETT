// How people here write when nobody is going to read it. One alphabet, drawn a
// stroke at a time for this town, and eight hands that each do something else
// to it. Nothing below is a typeface. Letters are lines, and the lines wander.
import { curve, type V2 } from './shop.ts';

/** x, y pairs. The letters o and x are one high, the line they stand on is 0. A point said twice is a corner. */
interface Glyph { w: number; s: V2[][] }
const g = (w: number, ...s: string[]): Glyph => ({ w, s: s.map(l => l.split(' ').map(p => p.split(',').map(Number) as V2)) });
export const LETTERS: Record<string, Glyph> = {
  a: g(1.12, '.86,.84 .5,1 .13,.68 .14,.2 .45,.0 .78,.32 .88,.88 .88,.88 .86,.3 .98,.02 1.12,.1'),
  b: g(.98, '.12,1.9 .1,1 .12,.06 .12,.06 .46,-.02 .84,.34 .74,.88 .4,.98 .13,.62'),
  c: g(.88, '.8,.84 .5,1 .14,.68 .14,.24 .46,0 .82,.18'),
  d: g(1.1, '.84,.84 .5,1 .12,.66 .14,.2 .45,0 .78,.3 .87,1 .9,1.9 .9,1.9 .86,.6 .92,.06 1.08,.08'),
  e: g(.9, '.16,.48 .5,.54 .78,.74 .54,1 .2,.78 .14,.3 .44,0 .84,.2'),
  f: g(.72, '.82,1.7 .6,1.9 .4,1.62 .36,.8 .34,0', '.06,.94 .68,1'),
  g: g(1.04, '.84,.84 .5,1 .12,.68 .14,.24 .45,.04 .78,.34 .88,.9 .88,.9 .86,0 .68,-.72 .3,-.8 .08,-.52'),
  h: g(1, '.13,1.9 .1,1 .1,0 .1,0 .15,.6 .45,1 .74,.8 .75,.28 .82,.02 .96,.06'),
  i: g(.46, '.14,1 .12,.3 .24,0 .42,.1', '.16,1.42 .19,1.5'),
  j: g(.5, '.32,1 .32,0 .18,-.7 -.1,-.74', '.34,1.42 .37,1.5'),
  k: g(.9, '.12,1.9 .1,0', '.72,.98 .16,.46 .16,.46 .44,.42 .7,.06 .84,.04'),
  l: g(.48, '.14,1.9 .12,.5 .22,.02 .42,.1'),
  m: g(1.42, '.1,1 .1,0 .1,0 .15,.66 .4,1 .61,.78 .61,0 .61,0 .66,.66 .92,1 1.14,.78 1.15,.24 1.24,.02 1.38,.08'),
  n: g(1, '.1,1 .1,0 .1,0 .15,.66 .45,1 .73,.78 .74,.24 .83,.02 .97,.08'),
  o: g(.98, '.52,1 .16,.72 .15,.26 .48,0 .84,.28 .82,.76 .52,1 .4,.95'),
  p: g(.98, '.12,1 .1,0 .08,-.85', '.11,.66 .42,1 .82,.76 .8,.24 .46,0 .12,.22'),
  q: g(1.08, '.84,.84 .5,1 .12,.66 .14,.2 .45,0 .78,.32 .88,.9 .88,.9 .88,-.4 .93,-.84 1.1,-.6'),
  r: g(.7, '.1,1 .1,0 .1,0 .15,.6 .38,.97 .64,.9'),
  s: g(.8, '.68,.84 .42,1 .16,.78 .4,.54 .66,.28 .42,0 .08,.14'),
  t: g(.7, '.34,1.52 .3,.5 .4,.02 .64,.12', '.04,1.02 .62,1.07'),
  u: g(1.04, '.1,1 .1,.3 .35,0 .67,.24 .8,1 .8,1 .78,.26 .88,.02 1.02,.08'),
  v: g(.84, '.06,1 .39,0 .39,0 .76,1'),
  w: g(1.22, '.06,1 .3,0 .3,0 .59,.84 .59,.84 .86,0 .86,0 1.14,1'),
  x: g(.82, '.08,1 .72,0', '.72,1 .06,0'),
  y: g(.94, '.1,1 .13,.4 .4,.1 .69,.4 .8,1 .8,1 .74,0 .5,-.74 .1,-.72'),
  z: g(.84, '.1,.96 .72,1 .72,1 .1,0 .1,0 .78,.04'),
  A: g(1.2, '.04,0 .6,1.85 .6,1.85 1.12,0', '.22,.64 .95,.67'),
  B: g(1.08, '.15,1.85 .14,0', '.08,1.8 .6,1.86 .85,1.45 .58,1.04 .2,.98 .2,.98 .74,.93 .97,.48 .66,.02 .12,0'),
  C: g(1.16, '1.04,1.54 .65,1.87 .17,1.3 .15,.56 .58,0 1.08,.3'),
  D: g(1.24, '.17,1.85 .16,0', '.05,1.79 .66,1.8 1.12,1.2 1.04,.4 .58,0 .1,.02'),
  E: g(1.04, '.98,1.78 .2,1.84 .2,1.84 .16,.98 .16,0 .16,0 .98,.04', '.18,.98 .82,1'),
  F: g(.96, '.98,1.8 .18,1.84 .18,1.84 .16,0', '.18,.98 .8,1'),
  G: g(1.22, '1.06,1.5 .65,1.87 .16,1.3 .14,.56 .6,0 1.08,.34 1.08,.86 1.08,.86 .66,.86'),
  H: g(1.2, '.16,1.85 .14,0', '1.04,1.85 1.04,0', '.16,.94 1.04,.98'),
  I: g(.4, '.2,1.85 .18,0'),
  J: g(.84, '.64,1.85 .64,.5 .38,0 .06,.24'),
  K: g(1.06, '.16,1.85 .14,0', '.96,1.85 .2,.86 .2,.86 1.02,0'),
  L: g(.94, '.16,1.85 .14,0 .14,0 .9,.02'),
  M: g(1.42, '.1,0 .16,1.85 .16,1.85 .69,.6 .69,.6 1.22,1.85 1.22,1.85 1.28,0'),
  N: g(1.18, '.14,0 .16,1.85 .16,1.85 .99,0 .99,0 1.01,1.85'),
  O: g(1.28, '.66,1.86 .17,1.3 .15,.54 .62,0 1.14,.56 1.12,1.32 .66,1.86 .52,1.82'),
  P: g(1.02, '.16,1.85 .14,0', '.08,1.8 .66,1.86 .93,1.36 .62,.88 .18,.9'),
  Q: g(1.3, '.66,1.86 .17,1.3 .15,.54 .62,0 1.14,.56 1.12,1.32 .66,1.86', '.74,.44 1.22,-.16'),
  R: g(1.08, '.16,1.85 .14,0', '.08,1.8 .66,1.86 .91,1.38 .6,.94 .2,.94 .2,.94 .98,0'),
  S: g(1.04, '.92,1.54 .55,1.87 .2,1.46 .52,.98 .92,.54 .55,0 .1,.3'),
  T: g(1.12, '.04,1.8 1.12,1.84', '.59,1.82 .57,0'),
  U: g(1.16, '.14,1.85 .14,.5 .54,0 .96,.46 1,1.85'),
  V: g(1.1, '.06,1.85 .54,0 .54,0 1.04,1.85'),
  W: g(1.6, '.06,1.85 .41,0 .41,0 .78,1.4 .78,1.4 1.17,0 1.17,0 1.54,1.85'),
  X: g(1.06, '.08,1.85 .98,0', '.96,1.85 .06,0'),
  Y: g(1.06, '.06,1.85 .53,.92 .53,.92 1.02,1.85', '.53,.92 .5,0'),
  Z: g(1.04, '.1,1.8 .94,1.84 .94,1.84 .08,0 .08,0 1,.04'),
  0: g(1.02, '.52,1.8 .17,1.3 .15,.5 .5,0 .88,.5 .87,1.3 .52,1.8'), 1: g(.52, '.12,1.44 .32,1.8 .32,1.8 .3,0'), 2: g(1, '.12,1.4 .5,1.8 .86,1.4 .6,.8 .1,0 .1,0 .92,.04'), 3: g(.96, '.14,1.62 .5,1.8 .8,1.42 .46,1 .46,1 .86,.56 .5,0 .1,.22'),
  4: g(1.02, '.7,1.8 .1,.58 .1,.58 .96,.62', '.7,1.12 .68,0'), 5: g(.98, '.84,1.78 .24,1.8 .24,1.8 .18,1 .18,1 .6,1.12 .88,.6 .52,0 .1,.2'), 6: g(.98, '.74,1.7 .3,1.22 .14,.5 .48,0 .84,.42 .54,.88 .18,.56'), 7: g(.94, '.1,1.78 .88,1.8 .88,1.8 .36,0'),
  8: g(.98, '.5,.96 .2,1.4 .5,1.8 .8,1.4 .5,.96 .14,.48 .5,0 .86,.48 .5,.96'), 9: g(.98, '.82,1.3 .5,.92 .16,1.36 .5,1.8 .82,1.3 .8,.6 .56,0'),
  '’': g(.3, '.18,1.9 .1,1.56'), ',': g(.4, '.18,.1 .08,-.3'), '.': g(.4, '.12,.02 .17,.07'), '?': g(.84, '.08,1.48 .4,1.86 .75,1.5 .5,1.02 .4,.5', '.39,.02 .44,.07'), '!': g(.4, '.2,1.85 .17,.5', '.15,.02 .2,.07'),
  '-': g(.7, '.1,.62 .58,.66'), '—': g(1.4, '.1,.62 1.24,.66'), ':': g(.4, '.15,.84 .19,.89', '.13,.06 .17,.11'), '“': g(.5, '.12,1.9 .16,1.58', '.34,1.9 .38,1.58'), '”': g(.5, '.16,1.9 .1,1.58', '.38,1.9 .32,1.58'), '(': g(.5, '.42,2 .16,1.2 .2,.2 .42,-.3'), ')': g(.5, '.08,2 .34,1.2 .3,.2 .08,-.3'),
};
/** Letters it is easy to go on from without picking the pencil up, and letters it is easy to arrive at. */
const OUT = /[acdehiklmnotuvwrs]/, INTO = /[abcdeghijklmnopqrstuvwy]/;

export interface Hand {
  /** Leaning into it, or away. */ slant: number;
  /** Letters wide or narrow, and tall ones taller or not. */ wide: number; tall?: number;
  /** Room between letters, and between words. */ gap: number; word: number;
  /** How far a hand is from doing the same thing twice, and whether it shakes. */ loose: number; shake?: number;
  /** Joined up, as often as this. */ join?: number;
  /** All of it in capitals, the way people do who sign for things. */ caps?: true;
  /** Uphill or down, over the length of a line. */ climb?: number;
  /** What it's in: how wide it goes, what color, and how much it gives out. */ nib: number; ink: number; soft: number;
}
export const HANDS: Record<string, Hand> = {
  // He draws for a living, or would like to. Upright, even, a hard pencil.
  kit: { slant: .03, wide: .96, tall: .94, gap: .16, word: .72, loose: .35, nib: .14, ink: 0x4c4e53, soft: .22 },
  // A blunt one from behind her ear, and she leans on it.
  jo: { slant: -.1, wide: 1.12, tall: .88, gap: .12, word: .66, loose: .8, nib: .235, ink: 0x3c3d42, soft: .3 },
  // Written against a steering wheel.
  ruth: { slant: .3, wide: 1.02, tall: 1.02, gap: .02, word: .62, loose: .9, join: .8, climb: .02, nib: .13, ink: 0x2c4377, soft: .1 },
  // The good pen, out of the chart drawer.
  nell: { slant: .2, wide: .84, tall: 1.12, gap: .07, word: .62, loose: .4, join: .35, nib: .15, ink: 0x232a3a, soft: .12 },
  // Everything he writes has to be read by somebody in a worse light.
  hollis: { slant: 0, wide: .92, gap: .24, word: .74, loose: .18, caps: true, nib: .15, ink: 0x4a4b50, soft: .16 },
  // Fast, round, and going uphill.
  wren: { slant: .12, wide: 1.1, tall: .96, gap: .08, word: .6, loose: 1, join: .3, climb: .045, nib: .165, ink: 0x414349, soft: .26 },
  // Taught by a school that still has a nib in every desk.
  etta: { slant: .1, wide: 1.04, tall: 1.06, gap: 0, word: .7, loose: .3, join: 1, nib: .125, ink: 0x31497a, soft: .08 },
  // Seventy-eight, and it was a good hand once.
  emmett: { slant: .24, wide: 1, tall: 1.14, gap: .05, word: .7, loose: .7, shake: .055, join: .7, climb: -.03, nib: .13, ink: 0x54402c, soft: .18 },
  // Whoever has been asking.
  you: { slant: .08, wide: 1, gap: .1, word: .66, loose: .6, join: .2, nib: .15, ink: 0x45474c, soft: .22 },
};

/** Little dice of its own, so that the same person writes the same thing the same way. */
function dice(s: string): () => number { let n = 2166136261; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619) >>> 0; return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }; }
const spell = (h: Hand, t: string) => h.caps ? t.toUpperCase() : t;
/** How far across a word goes, with letters o one high. */
const breadth = (h: Hand, t: string) => [...spell(h, t)].reduce((x, c) => x + ((LETTERS[c]?.w ?? .5) * h.wide + h.gap) * (h.caps ? .92 : 1), 0);

/** Broken into lines the way somebody does who can see the edge coming. As even as it will go. */
export function lines(h: Hand, t: string, most: number): string[] {
  const words = t.split(' '), w = words.map(x => breadth(h, x)), n = words.length; let best = [t], cost = Infinity;
  for (let mask = 0; mask < 1 << Math.min(n - 1, 16); mask++) { let k = 1; for (let m = mask; m; m &= m - 1) k++; if (k > most) continue; const out: string[] = [], len: number[] = []; let line = '', l = 0; words.forEach((x, i) => { line += (line ? ' ' : '') + x; l += w[i] + (l ? h.word : 0); if (mask >> i & 1 || i === n - 1) { out.push(line); len.push(l); line = ''; l = 0; } }); const c = Math.max(...len) * (1 + .0 * k) + k * .001; if (c < cost) { cost = c; best = out; } }
  return best;
}
export interface Written { strokes: V2[][]; /** How wide it came out, and how tall an o. */ w: number; o: number; nib: number }
/**
 * Somebody's own writing, as strokes, to fit a space this wide and this high
 * with its middle at 0, 0. As large as it will go, but never larger than `top`.
 */
export function written(who: string, t: string, wide: number, high: number, top = 7): Written {
  const h = HANDS[who] ?? HANDS.you, tall = h.tall ?? 1, pitch = h.caps ? 2.75 : 2.7 * (.4 + .6 * tall), rand = dice(who + t), r = () => rand() * 2 - 1; let pick = [t], o = 0;
  for (let k = 1; k <= 4; k++) { const l = lines(h, t, k), across = Math.max(...l.map(x => breadth(h, x) + (x.split(' ').length - 1) * (h.word - breadth(h, ' ')))), size = Math.min(top, wide / across, high / (pitch * (l.length - 1) + (h.caps ? 1.9 : 2.5 * tall))); if (size > o * 1.04) { o = size; pick = l; } }
  const rows: { s: V2[][]; x: number; y: number }[] = [], n = pick.length;
  pick.forEach((line, i) => {
    const y0 = ((n - 1) / 2 - i) * pitch * o - (h.caps ? .92 : .78 * tall) * o, start: V2[][] = []; let x = r() * .5 * h.loose, joined: V2 | null = null; const chars = [...spell(h, line)];
    chars.forEach((c, j) => {
      if (c === ' ') { x += h.word * (1 + r() * .16 * h.loose); joined = null; return; }
      const q = LETTERS[c]; if (!q) return; const k = 1 + r() * .07 * h.loose, a = r() * .05 * h.loose, up = r() * .06 * h.loose, m = h.caps ? .92 : 1, C = Math.cos(a), S = Math.sin(a);
      // Tall ones reach as high as their owner likes, and everything leans together.
      const put = ([u, v]: V2): V2 => { const y = (v > 1 ? 1 + (v - 1) * tall : v) * k * m, z = u * h.wide * k * m; return [x + z * C - y * S + y * h.slant + r() * .02 * h.loose + r() * (h.shake ?? 0), y * C + z * S + up + r() * .02 * h.loose + r() * (h.shake ?? 0)]; };
      q.s.forEach((s, e) => { const p = s.map(put); if (e === 0 && joined && INTO.test(c) && !h.caps) { const last = start[start.length - 1], [ax, ay] = joined, [bx, by] = p[0]; last.push([ax + (bx - ax) * .55, ay + (by - ay) * .3 - .02], p[0], ...p); } else start.push(p); });
      const first = start.length - q.s.length, main = start[Math.max(0, q.s.length > 1 ? first : start.length - 1)]; joined = h.join && OUT.test(c) && j + 1 < chars.length && chars[j + 1] !== ' ' && q.s.length === 1 && rand() < h.join ? main[main.length - 1] : null;
      x += (q.w * h.wide * k + h.gap * (1 + r() * .5 * h.loose)) * m;
    });
    rows.push({ s: start, x, y: y0 });
  });
  // Every line begins where the last one did, or meant to.
  const broad = Math.max(...rows.map(l => l.x)), drift = h.climb ?? 0, out: V2[][] = []; for (const [i, l] of rows.entries()) { const in_ = i ? r() * .5 * h.loose : 0; for (const s of l.s) out.push(slim(curve(s, 5).map(([u, v]): V2 => [(u + in_ - broad / 2) * o, l.y + (v + (u - broad / 2) * drift) * o]), .02 * o)); }
  return { strokes: out, w: broad * o, o, nib: h.nib * o };
}
/** The same line with no more points in it than it needs. */
function slim(p: V2[], off: number): V2[] {
  if (p.length < 3) return p; const a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); let far = 0, at = 0; for (let i = 1; i < p.length - 1; i++) { const d = l > 1e-6 ? Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / l : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d > far) { far = d; at = i; } }
  return far <= off ? [a, b] : [...slim(p.slice(0, at + 1), off).slice(0, -1), ...slim(p.slice(at), off)];
}
