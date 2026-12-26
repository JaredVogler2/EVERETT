// What makes one face not another. Every number is something a carver could
// measure with callipers: millimetres on the head, eye line at zero.
import { both, carve, clamp, egg, join, mix, stick, type Field } from './clay.ts';

export interface Face {
  /** Skull: half width, height, depth, and where its middle sits. */
  skW: number; skH: number; skD: number; skY: number; skZ: number;
  /** Forehead, then the wedge of the face below it. */
  foW: number; foY: number; foZ: number; faW: number; faY: number; faZ: number; faH: number;
  /** Corner of the jaw, chin. */
  jaX: number; jaY: number; jaZ: number; jaR: number; chY: number; chZ: number; chR: number; chW: number;
  /** Cheekbone, and the softness under it. */
  cbX: number; cbY: number; cbZ: number; cbR: number; cfX: number; cfY: number; cfZ: number; cfR: number;
  brY: number; brZ: number; brR: number;
  /** Eye: middle, ball, opening in degrees either side, up and down, slant. */
  eyX: number; eyZ: number; eyR: number; eyA: number; eyU: number; eyL: number; eyT: number;
  noY: number; noZ: number; noR: number; tiY: number; tiZ: number; tiR: number; hump: number; wiX: number; wiY: number; wiR: number; baY: number;
  muY: number; muZ: number; muW: number; moW: number; liU: number; liL: number; pout: number; moT: number;
  earS: number; earO: number; neR: number;
  /** Brow hair: thickness, arch, distance from the middle. */
  hbT: number; hbA: number; hbX: number; /** inner ends: up for a gentle face, down for a stern one */ hbS: number;
  /** 0..1: hollow temples and cheeks, heavy upper lids, bags, the fold beside the mouth, jowls, neck cords, freckle-red in the cheeks. */
  gaunt: number; hood: number; bag: number; fold: number; jowl: number; cord: number; rose: number;
  /** Which way this face is not quite even. Each about -1..1. */
  s1: number; s2: number; s3: number; s4: number;
}

const adult: Face = {
  skW: 74, skH: 91, skD: 89, skY: 31, skZ: -11, foW: 57, foY: 36, foZ: 86, faW: 55, faY: -32, faZ: 83, faH: 70,
  jaX: 47, jaY: -61, jaZ: 4, jaR: 14, chY: -92, chZ: 90, chR: 15, chW: 19, cbX: 47, cbY: -19, cbZ: 47, cbR: 17, cfX: 34, cfY: -46, cfZ: 52, cfR: 22,
  brY: 18.5, brZ: 88.5, brR: 8.5, eyX: 33.5, eyZ: 59.5, eyR: 19.5, eyA: 50, eyU: 27, eyL: 20, eyT: 3,
  noY: 3, noZ: 84, noR: 7.6, tiY: -32, tiZ: 113, tiR: 11, hump: 0, wiX: 12.6, wiY: -36.5, wiR: 7.4, baY: -42,
  muY: -64, muZ: 92.5, muW: 34, moW: 26.5, liU: 5.8, liL: 7.8, pout: 3, moT: 1.5, earS: 1.1, earO: 0.5, neR: 50, hbT: 1.45, hbA: 3, hbX: 10, hbS: 1,
  gaunt: 0, hood: 0.15, bag: 0.1, fold: 0.15, jowl: 0, cord: 0.2, rose: 0.5, s1: 0, s2: 0, s3: 0, s4: 0,
};
const eight: Face = {
  ...adult, skW: 71, skH: 87, skD: 87, skY: 31, skZ: -11, foW: 57, foY: 36, foZ: 84, faW: 51, faY: -25, faZ: 76, faH: 57,
  jaX: 41, jaY: -48, jaZ: 6, jaR: 13, chY: -72, chZ: 78, chR: 12, chW: 15, cbX: 43, cbY: -15, cbZ: 44, cbR: 15, cfX: 32, cfY: -35, cfZ: 48, cfR: 22,
  brY: 18, brZ: 80, brR: 5.5, eyX: 32, eyZ: 52.5, eyR: 20, eyA: 51, eyU: 30, eyL: 23, eyT: 2,
  noY: 1, noZ: 76, noR: 5.6, tiY: -24.5, tiZ: 94, tiR: 8.6, wiX: 10.4, wiY: -28, wiR: 6, baY: -32,
  muY: -49.5, muZ: 83, muW: 28, moW: 21.5, liU: 5.2, liL: 6.6, pout: 2.6, moT: 1.8, earS: 1.02, earO: 0.6, neR: 39, hbT: 1, hbA: 3, hbX: 10, gaunt: 0, hood: 0, bag: 0, fold: 0, jowl: 0, cord: 0, rose: 0.8,
};
const three: Face = {
  ...eight, skW: 69, skH: 83, skD: 84, skY: 30, foY: 34, foZ: 82, faW: 50, faY: -21, faZ: 71, faH: 49,
  jaX: 37, jaY: -40, jaZ: 8, jaR: 14, chY: -60, chZ: 71, chR: 11.5, chW: 14, cbX: 41, cbY: -14, cbZ: 42, cbR: 14, cfX: 31, cfY: -30, cfZ: 47, cfR: 24,
  brY: 17.5, brZ: 76, brR: 4.5, eyX: 30.5, eyZ: 49, eyR: 20, eyA: 52, eyU: 31, eyL: 25,
  noY: -1, noZ: 72, noR: 5, tiY: -20, tiZ: 86, tiR: 7.8, wiX: 9.2, wiY: -22.5, wiR: 5.3, baY: -26,
  muY: -41.5, muZ: 76, muW: 26, moW: 18.5, liU: 5, liL: 6.2, pout: 3, earS: 0.94, neR: 33, hbT: 0.85, rose: 1,
};
const KEYS = Object.keys(adult) as (keyof Face)[];
const between = (a: Face, b: Face, t: number): Face => { const o = { ...a }; for (const k of KEYS) o[k] = mix(a[k], b[k], t); return o; };

/** An ordinary face of this age. fem runs 0..1, soft is how round the person is. */
export function plainFace(age: number, fem: number, build: number, round: number): Face {
  const f = age <= 3 ? { ...three } : age < 8 ? between(three, eight, (age - 3) / 5) : age < 19 ? between(eight, adult, ((age - 8) / 11) ** 0.9) : { ...adult };
  const grown = clamp((age - 11) / 8), old = clamp((age - 46) / 38), g = fem * grown, m = (1 - fem) * grown;
  f.jaX += -3.5 * g + 2 * m; f.jaR += -1.5 * g + m; f.chW += -3 * g + 1.5 * m; f.chR -= g; f.brZ += -2.4 * g + 0.8 * m; f.brR += -2 * g + m; f.brY += 1.2 * g; f.foZ += 1.5 * g;
  f.tiZ -= 2.5 * g; f.tiR -= 1 * g; f.noR -= 0.7 * g; f.wiX -= 1 * g; f.liU += 1.3 * g; f.liL += 1.2 * g; f.pout += 0.5 * g; f.eyU += 1.8 * g; f.eyA += 1.2 * g; f.neR += -5.5 * g + 2 * m; f.hbT -= 0.3 * g; f.hbA += 1.2 * g; f.faH -= 2 * g; f.chY += 2 * g; f.cbZ += 1.5 * g; f.earS -= 0.05 * g;
  const w = (build - 0.5) * (0.4 + 0.6 * grown);
  f.faW += 6 * w + 4 * round * grown; f.cfR += 3 * w + 4.5 * round * (0.3 + 0.7 * grown); f.cfX += 2 * w + 2 * round; f.jaX += 7 * w; f.neR += 13 * w + 4 * round * grown; f.chW += 4 * w; f.jowl += 0.55 * round * grown; f.gaunt += clamp(0.42 - build) * 1.3 * grown;
  // The years. Fat goes down, cartilage goes on, corners fall.
  f.fold += 0.75 * old; f.bag += 0.7 * old; f.hood += 0.55 * old; f.jowl += 0.45 * old; f.cord += 0.8 * old * (1 - round * 0.6); f.gaunt += 0.4 * old * (1 - round); f.tiY -= 2.6 * old; f.tiR += 0.8 * old; f.tiZ += old; f.earS += 0.12 * old; f.liU -= 2.4 * old; f.liL -= 2.2 * old; f.pout -= 1.2 * old;
  f.eyU -= 4 * old; f.eyL -= 1.5 * old; f.cfY -= 5 * old; f.moT -= 1.1 * old; f.brY -= 1.6 * old; f.chZ += 1.5 * old; f.rose += 0.2 * old; f.muZ -= 1.5 * old;
  return f;
}

/** What a carver would say about a face, each word from about -1 to 1 either side of ordinary for that age. */
export interface Cut {
  nose?: number; long?: number; hump?: number; tip?: number; wings?: number; jaw?: number; chin?: number; face?: number; cheek?: number; bone?: number; ridge?: number; skull?: number;
  brow?: number; arch?: number; tilt?: number; eyes?: number; gap?: number; slant?: number; lid?: number; bags?: number; mouth?: number; lips?: number; smile?: number; ears?: number; jug?: number; rose?: number; lines?: number;
}
export function recut(f: Face, c: Cut, k = 1): Face {
  const g = (x: number | undefined) => (x ?? 0) * k; let v: number;
  v = g(c.nose); f.tiR += 2.3 * v; f.noR += 1.3 * v; f.tiZ += 4.5 * v; f.wiX += 1.6 * v; f.wiR += v;
  v = g(c.long); f.tiY -= 4.6 * v; f.wiY -= 4.6 * v; f.baY -= 4.6 * v; f.muY -= 3.4 * v; f.chY -= 2.8 * v; f.jaY -= 1.5 * v;
  v = g(c.hump); f.hump += v > 0 ? 4.6 * v : 1.6 * v; f.noZ += v > 0 ? 1.5 * v : 3 * v; f.tiY -= v > 0 ? 1.4 * v : 0;
  v = g(c.tip); f.tiY += 3.4 * v; f.tiZ += 1.2 * v; f.baY += 0.8 * v;
  v = g(c.wings); f.wiX += 2.7 * v; f.wiR += 1.1 * v; f.tiR += 0.9 * v; f.noR += 0.6 * v;
  v = g(c.jaw); f.jaX += 6 * v; f.jaR += 1.8 * v; f.jaY -= 3 * v; f.faW += 3 * v; f.chW += 3.4 * v;
  v = g(c.chin); f.chY -= 4.6 * v; f.chZ += 4 * v; f.chR += 1.8 * v; f.chW += 1.4 * v;
  v = g(c.face); f.faH += 5 * v; f.chY -= 6 * v; f.muY -= 4 * v; f.jaY -= 5 * v; f.baY -= 2.2 * v; f.tiY -= 2.2 * v; f.wiY -= 2.2 * v; f.faW -= 1.5 * v;
  v = g(c.cheek); f.cfR += 4.4 * v; f.cfX += 2 * v; f.faW += 2.4 * v; f.gaunt = Math.max(0, f.gaunt - (v > 0 ? 0.6 : 0.75) * v);
  v = g(c.bone); f.cbX += 3 * v; f.cbR += 1.5 * v; f.cbZ += 3 * v;
  v = g(c.ridge); f.brZ += 2.8 * v; f.brR += 1.9 * v; f.brY -= v;
  v = g(c.skull); f.skW += 4 * v; f.foW += 3 * v; f.skH += 2 * v;
  v = g(c.brow); f.hbT *= 1 + 0.5 * v; v = g(c.arch); f.hbA += 3 * v; f.brY += 0.8 * v; f.hbS += 1.5 * g(c.tilt);
  v = g(c.eyes); f.eyR += 1.5 * v; f.eyU += 2.4 * v; f.eyL += 1.8 * v; v = g(c.gap); f.eyX += 2.4 * v; f.hbX += 2 * v; f.eyT += 4.6 * g(c.slant); v = g(c.lid); f.hood += 0.42 * v; f.eyU -= 2.6 * v; f.bag += 0.5 * g(c.bags);
  v = g(c.mouth); f.moW += 4 * v; f.muW += 3.6 * v; v = g(c.lips); f.liU += 2 * v; f.liL += 2.4 * v; f.pout += v; f.moT += 2.2 * g(c.smile);
  f.earS += 0.16 * g(c.ears); f.earO += 0.5 * g(c.jug); f.rose += 0.5 * g(c.rose); f.fold += 0.4 * g(c.lines);
  f.hood = clamp(f.hood); f.bag = clamp(f.bag, 0, 1.2); f.fold = clamp(f.fold, 0, 1.3); f.gaunt = clamp(f.gaunt, 0, 1) * 0.86;
  // Keep the parts in order: the mouth below the nose, the chin below the mouth.
  f.muY = Math.min(f.muY, f.baY - 15 * f.chR / 15); f.chY = Math.min(f.chY, f.muY - f.chR * 1.45); return f;
}

/** The head as one soft solid, lids and lips left for later. */
export function headField(q: Face): Field {
  const { skW, skH, skD, skY, skZ, foW, foY, foZ, faW, faY, faZ, faH, jaX, jaY, jaZ, jaR, chY, chZ, chR, chW, cbX, cbY, cbZ, cbR, cfX, cfY, cfZ, cfR, brY, brZ, brR, eyX, eyZ, eyR, noY, noZ, noR, tiY, tiZ, tiR, hump, wiX, wiY, wiR, baY, muY, muZ, muW, neR, gaunt, fold, jowl } = q;
  const midY = mix(noY, tiY, 0.45), midZ = mix(noZ, tiZ, 0.45) + hump, midR = mix(noR, tiR, 0.4);
  return (x, y, z) => {
    x -= q.s1 * 1.1 * clamp(-y / 60, -0.2, 1.2);
    const a = Math.sqrt(x * x + 5);
    let d = egg(x, y, z, 0, skY, skZ, skW, skH, skD);
    d = join(d, egg(x, y, z, 0, foY, foZ - 50, foW, 44, 50), 20);
    if (gaunt > 0.02 && z > 0) d = carve(d, egg(a, y, z, skW + 10, 22, 46, 12 + 4 * gaunt, 32, 30), 16);
    if (y < 62 && (z > -30 || y < -20)) {
      let e = egg(x, y, z, 0, faY, faZ - 54, faW, faH, 54);
      e = join(e, stick(a, y, z, jaX, jaY, jaZ, chW * 0.62, chY + 2, chZ - chR - 5, jaR, chR * 0.86), 15);
      e = join(e, egg(a, y, z, cfX, cfY, cfZ, cfR, cfR * 1.12, cfR), 15);
      if (jowl > 0.02) e = join(e, egg(a, y, z, jaX * 0.78, jaY - 13 - 5 * jowl, 40, 8 + 9 * jowl, 9 + 7 * jowl, 13 + 7 * jowl), 13);
      e = join(e, egg(a, y, z, cbX - 1.6 * gaunt, cbY, cbZ, cbR, cbR * 0.86, cbR), 15);
      if (gaunt > 0.02) e = carve(e, egg(a, y, z, cfX + 22, cfY - 4, cfZ + 12, 10 + 6 * gaunt, 19, 21), 18);
      e = join(e, egg(x, y, z, 0, muY + 1, muZ - 30, muW, 25, 30), 13);
      e = join(e, egg(x, y, z, 0, chY, chZ - chR, chW, chR, chR), 9);
      d = join(d, e, 18);
    }
    if (y > -52 && z > 30) {
      d = carve(d, egg(a, y, z, eyX, 1, brZ + 3, 19, 12.5, 17), 13);
      d = join(d, stick(a, y, z, 9, brY - 0.5, brZ - brR, eyX + 15, brY - 2, brZ - brR - 21, brR, brR * 0.86), 8);
      d = join(d, Math.sqrt((a - eyX) ** 2 + y * y + (z - eyZ) ** 2) - eyR - 1.4, 6);
    }
    if (y < 30 && y > baY - 24 && z > 40) {
      let n = join(stick(x, y, z, 0, noY + 5, noZ - noR - 1, 0, midY, midZ - midR, noR * 0.95, midR), stick(x, y, z, 0, midY, midZ - midR, 0, tiY + 2, tiZ - tiR - 0.5, midR, tiR * 0.86), 3);
      // Two flat cuts down the flanks give the nose its planes.
      n = both(n, (a * 0.84 + (z - mix(noZ, tiZ, clamp((noY - y) / (noY - tiY)))) * 0.54) - mix(2.6, 4.2, clamp((noY - y) / 40)), 3.4);
      n = join(n, Math.sqrt(x * x * 0.92 + (y - tiY) ** 2 * 1.04 + (z - (tiZ - tiR)) ** 2) - tiR, 5);
      n = join(n, egg(a, y, z, wiX, wiY, tiZ - 22, wiR * 0.92, wiR, wiR * 1.55), 4.4);
      n = join(n, stick(x, y, z, 0, baY + 1.6, tiZ - 11, 0, baY - 1, muZ + 1, 3.3, 3.4), 3);
      n = both(n, baY - 1.4 - y - (z - tiZ + 16) * 0.12, 2.6);
      d = join(d, n, 6.5);
    }
    if (fold > 0.05 && y < -20 && y > -92 && z > 40) d += fold * 2.3 * Math.max(0, 1 - Math.abs(stick(a, y, z, wiX + 6.5, wiY + 1, muZ - 6, 31.5 * muW / 33, muY - 4, muZ - 17, 0, 0)) / 7) ** 2 - fold * 1.1 * Math.max(0, 1 - Math.abs(stick(a, y, z, wiX + 15, wiY - 1, muZ - 10, 39 * muW / 33, muY - 2, muZ - 24, 0, 0)) / 10) ** 2;
    d = join(d, neckField(q, x, y, z, neR), y < -40 ? 13 : 1);
    return d;
  };
}
/** Neck alone. It leans forward, more so with age. */
export function neckField(q: Face, x: number, y: number, z: number, r = q.neR): number {
  if (y > 10) return 60;
  const a = Math.sqrt(x * x + 5);
  let d = stick(x, y, z, 0, -40, -18, 0, -215, -38, r * 0.93, r * 1.06);
  // The two cords from behind the ears to the notch at the collar.
  if (z > -40) d = join(d, stick(a, y, z, r * 0.92, -52, -16, 11, -196, 12 + r * 0.1, 7, 6), 9 - 4 * q.cord) ;
  return d;
}
