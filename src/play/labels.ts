// Where the words go. A label stands beside the thing it belongs to and not on
// top of it, clear of the other labels, of faces, and of everybody if it can.
// A thin line says which thing is meant, and never runs through any words.

export interface Rect { x: number; y: number; w: number; h: number }
export interface Disc { x: number; y: number; r: number }
/** Some words to find a place for: the middle of the thing on the screen, how far it reaches to either side, how much room the words want, and where they stood a moment ago, from the thing. */
export interface Block { x: number; y: number; rx: number; ry: number; w: number; h: number; was: readonly [number, number] | null; /** Said to nobody and about nothing in sight. */ free?: boolean }
export type Side = 'right' | 'left' | 'under' | 'over';
export interface Spot extends Rect { side: Side; /** From the thing to the words. */ line: readonly [number, number, number, number] | null }
export interface Room { w: number; h: number; /** What is kept clear along the head and the foot. */ head: number; foot: number }

const GAPS = [13, 24, 40, 62, 92, 130, 180, 240, 320], EDGE = 8, CLEAR = 6, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const over = (a: Rect, b: Rect, by = 0): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w + by) - Math.max(a.x, b.x - by)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h + by) - Math.max(a.y, b.y - by));
/** Does a straight line touch a box? */
export function crosses([x0, y0, x1, y1]: readonly [number, number, number, number], r: Rect): boolean {
  let a = 0, b = 1; const dx = x1 - x0, dy = y1 - y0;
  for (const [d, lo, hi] of [[dx, r.x - x0, r.x + r.w - x0], [dy, r.y - y0, r.y + r.h - y0]] as const) { if (Math.abs(d) < 1e-6) { if (lo > 0 || hi < 0) return false; continue; } const p = lo / d, q = hi / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
  return a < b;
}
/** From the middle of the thing to the nearest edge of the words. */
export function lineTo(b: { x: number; y: number }, r: Rect): readonly [number, number, number, number] | null {
  const x = clamp(b.x, r.x, r.x + r.w), y = clamp(b.y, r.y, r.y + r.h); if (x === b.x && y === b.y) return null;
  // A line that comes in level looks meant. One that comes in at a corner looks like an accident.
  const inX = Math.min(16, r.w / 2), inY = Math.min(16, r.h / 2); return b.x < r.x || b.x > r.x + r.w ? [b.x, b.y, x, clamp(b.y, r.y + inY, r.y + r.h - inY)] : [b.x, b.y, clamp(b.x, r.x + inX, r.x + r.w - inX), y];
}

/** Clip the leader from the text to the near edge of the subject.
 * Stop at the first face in the way, with room for the dot. Sampling
 * along the line used to miss small faces on long diagonals. */
export function shorten([x, y, x0, y0]: readonly [number, number, number, number], rx: number, ry: number, faces: readonly Disc[]): [number, number] {
  const dx = x - x0, dy = y - y0, length2 = dx * dx + dy * dy;
  if (!length2) return [x0, y0];
  let end = 1 - 1 / Math.max(1, Math.abs(dx) / rx, Math.abs(dy) / ry);
  for (const f of faces) {
    const a = f.x - x0, b = f.y - y0, radius = f.r + 5;
    const distance2 = a * a + b * b - radius * radius, along = a * dx + b * dy;
    if (distance2 <= 0) return [x0, y0];
    if (along <= 0) continue;
    const discriminant = along * along - length2 * distance2;
    if (discriminant >= 0) end = Math.min(end, (along - Math.sqrt(discriminant)) / length2);
  }
  return [x0 + dx * end, y0 + dy * end];
}

/** Find a place for each, most important first, and then go round again: the first of them did not know what the last would need. `kept` is taken already, `faces` are never to be covered if that can be helped, and `bodies` only if there is nowhere better. `fresh`: the picture has just come to rest, so this is worth some thought. Whoever goes first may have the only place that would have done for another, so everybody gets to go first once. */
export function place(blocks: readonly Block[], room: Room, kept: readonly Rect[], faces: readonly Disc[] = [], bodies: readonly Rect[] = [], fresh = false): Spot[] {
  const n = blocks.length; let [best, least] = settle(blocks, blocks.map((_, i) => i), room, kept, faces, bodies, fresh);
  if (fresh && n > 1 && n < 8) for (let k = 1; k < n; k++) { const [spots, cost] = settle(blocks, [k, ...blocks.map((_, i) => i).filter(i => i !== k)], room, kept, faces, bodies, fresh); if (cost < least - 1) { best = spots; least = cost; } }
  return best;
}
function settle(blocks: readonly Block[], order: readonly number[], room: Room, kept: readonly Rect[], faces: readonly Disc[], bodies: readonly Rect[], fresh: boolean): [Spot[], number] {
  const out: Spot[] = [], costs: number[] = [], still = fresh ? [18, .12] : [60, .5];
  for (let round = 0; round < (blocks.length > 1 ? 3 : 1); round++) for (const i of order) {
    const b = blocks[i], others = out.filter((_, j) => j !== i), taken: Rect[] = [...kept, ...others], lines = others.flatMap(o => o.line ? [o.line] : []);
    const { w, h } = b, minX = EDGE, maxX = Math.max(EDGE, room.w - w - EDGE), minY = room.head, maxY = Math.max(room.head, room.h - room.foot - h), rightward = b.x < room.w * .56;
    let best: Spot | null = null, least = Infinity;
    const consider = (x: number, y: number, side: Side, c0: number, force = false) => {
      if (x < minX - .01 || x > maxX + .01 || y < minY - .01 || y > maxY + .01) return; const r = { x, y, w, h }; let c = c0; if (b.was) c += Math.min(still[0], Math.hypot(x - b.x - b.was[0], y - b.y - b.was[1]) * still[1]); if (c >= least) return;
      for (const t of taken) { const o = over(r, t, CLEAR); if (o) { if (!force) return; c += 900 + o; } }
      if (!b.free && over(r, { x: b.x - 9, y: b.y - 9, w: 18, h: 18 })) { if (!force) return; c += 500; }
      for (const f of faces) { const dx = Math.max(x - f.x, 0, f.x - x - w), dy = Math.max(y - f.y, 0, f.y - y - h); if (dx * dx + dy * dy < f.r * f.r) c += 190; }
      for (const q of bodies) c += 70 * over(r, q) / (w * h);
      blocks.forEach((o, j) => { if (j !== i && !o.free && o.x > x - 8 && o.x < x + w + 8 && o.y > y - 8 && o.y < y + h + 8) c += 90; });
      const line = b.free ? null : lineTo(b, r); if (line) for (const t of taken) if (crosses(line, t)) c += 120; for (const l of lines) if (crosses(l, r)) c += 120;
      if (c < least) { least = c; best = { ...r, side, line }; }
    };
    if (b.free) for (const g of [0, ...GAPS]) for (const s of g ? [-1, 1] : [1]) for (const d of [0, -.5, .5]) consider(clamp(b.x - w / 2 + d * w, minX, maxX), clamp(b.y - h / 2 + s * g, minY, maxY), 'over', g * .7 + Math.abs(d) * 40);
    else for (const g of GAPS) {
      for (const slide of [0, -.5, .5, -1, 1]) {
        const y = clamp(b.y - h / 2 + slide * (h / 2 + b.ry * .5), minY, maxY), x = b.x - w / 2 + slide * w * .5, bend = Math.abs(slide) * 9;
        consider(b.x + b.rx + g, y, 'right', g * .6 + bend + (rightward ? 0 : 9)); consider(b.x - b.rx - g - w, y, 'left', g * .6 + bend + (rightward ? 9 : 0));
        consider(clamp(x, minX, maxX), b.y + b.ry + g, 'under', g * .6 + bend + 12); consider(clamp(x, minX, maxX), b.y - b.ry - g - h, 'over', g * .6 + bend + 15);
      }
    }
    // Nothing free anywhere near. Then the nearest gap there is, however far off; and if there is none, on top of the least.
    for (const force of [false, true]) if (!best) for (let y = minY; y <= maxY + .01; y += 12) for (let q = 0; q <= 8; q++) { const x = minX + (maxX - minX) * q / 8; consider(x, y, x > b.x ? 'right' : x + w < b.x ? 'left' : y > b.y ? 'under' : 'over', 200 + Math.hypot(x + w / 2 - b.x, y + h / 2 - b.y) * .6, force); }
    const spot: Spot = best ?? { x: clamp(b.x, minX, maxX), y: clamp(b.y, minY, maxY), w, h, side: 'right', line: null }; out[i] = spot; costs[i] = best ? least : 1e6;
  }
  return [out, costs.reduce((a, c) => a + c, 0)];
}
