// Rooms people walk into. One list of openings cuts the outside wall, the inside
// wall and the thickness between them, so a window is the same window from both
// sides. Openings are given in world coordinates along the wall they are in.
import type { Kit, Mesh, Paint, V3 } from '../../kit.ts';
import { M } from '../../kit.ts';
import { P } from '../palette.ts';
import { BRICK, COURSE, bar, card, clamp, lay, mix, plain, reveal, sash, tint, wall, type Hole } from './bits.ts';

export interface Box { x0: number; x1: number; z0: number; z1: number }
export type Side = 'w' | 'e' | 'n' | 's';
/** Something cut through a wall. `at` is its middle, `y` its foot above the floor. */
export interface Gap { s: Side; at: number; y: number; w: number; h: number; kind?: 'door' | 'window' | 'arch' }

export const span = (b: Box, s: Side) => s === 'w' || s === 'e' ? b.z1 - b.z0 : b.x1 - b.x0;
/** Stand outside a side and look at it, or, `inside`, stand in the room and look at the same wall. */
export function side(k: Kit, b: Box, s: Side, y: number, inside: boolean, build: (k: Kit, length: number) => void) {
  const c: Record<Side, [number, number, number, number]> = { w: [b.x0, b.z0, b.x0, b.z1], s: [b.x0, b.z1, b.x1, b.z1], e: [b.x1, b.z1, b.x1, b.z0], n: [b.x1, b.z0, b.x0, b.z0] }, [p, q, u, v] = c[s];
  inside ? wall(k, u, v, p, q, y, build) : wall(k, p, q, u, v, y, build);
}
/** The same opening measured from the left, as seen from one side or the other. */
export function hole(b: Box, g: Gap, inside = false): Hole {
  const u = g.s === 'w' ? g.at - b.z0 : g.s === 'e' ? b.z1 - g.at : g.s === 's' ? g.at - b.x0 : b.x1 - g.at, L = span(b, g.s), m = inside ? L - u : u;
  return { x: m - g.w / 2, y: g.y, w: g.w, h: g.h };
}
export const holes = (b: Box, gaps: readonly Gap[], s: Side, inside = false): Hole[] => gaps.filter(g => g.s === s).map(g => hole(b, g, inside));
/** Nudge an opening onto the brick. */
export function course(b: Box, g: Gap): Gap { const o = hole(b, g), x = Math.round(o.x / BRICK) * BRICK, w = Math.max(1, Math.round(g.w / BRICK)) * BRICK, u = x + w / 2, at = g.s === 'w' ? b.z0 + u : g.s === 'e' ? b.z1 - u : g.s === 's' ? b.x0 + u : b.x1 - u; return { ...g, at, w, y: Math.round(g.y / COURSE) * COURSE, h: Math.max(1, Math.round(g.h / COURSE)) * COURSE }; }
export const inset = (b: Box, t: number): Box => ({ x0: b.x0 + t, x1: b.x1 - t, z0: b.z0 + t, z1: b.z1 - t });
/** World position of the middle of an opening, on the outer face. */
export const middle = (b: Box, g: Gap, y: number): V3 => [g.s === 'w' ? b.x0 : g.s === 'e' ? b.x1 : g.at, y + g.y + g.h / 2, g.s === 'n' ? b.z0 : g.s === 's' ? b.z1 : g.at];

/** Floorboards, laid by more than one person. Runs along `along`. */
export function planks(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, along: 'x' | 'z', paint: Paint, opt: { w?: number; odd?: Paint; odds?: number; run?: number; gap?: number } = {}) {
  const W = along === 'x' ? z1 - z0 : x1 - x0, L = along === 'x' ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(W / (opt.w ?? 0.15))), s = W / n, g = (opt.gap ?? 0.008) / 2, run = opt.run ?? 2.6;
  lay(k.paint({ c: 0x1d1713, m: M.wood, vary: 0 }), x0, z0, x1, z1, y - 0.012);
  // And a lip all the way round, or the day comes in under the wall at the end of every joint.
  const c: V3[] = [[x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0]]; for (let i = 0; i < 4; i++) { const [a, , b] = c[i], [e, , f] = c[(i + 1) % 4]; k.sheet([a, y - 0.014, b], [e, y - 0.014, f], [e, y + 0.004, f], [a, y + 0.004, b]); }
  for (let i = 0; i < n; i++) { let a = 0, e = run * (0.3 + k.rand() * 0.8); while (a < L - 0.01) { const b = L - e < 0.5 ? L : e, dy = (k.rand() - 0.5) * 0.004; k.paint(opt.odd && k.rand() < (opt.odds ?? 0.06) ? opt.odd : paint); along === 'x' ? k.quad([x0 + a, y + dy, z0 + (i + 1) * s - g], [x0 + b - 0.003, y + dy, z0 + (i + 1) * s - g], [x0 + b - 0.003, y + dy, z0 + i * s + g], [x0 + a, y + dy, z0 + i * s + g]) : k.quad([x0 + i * s + g, y + dy, z0 + b - 0.003], [x0 + (i + 1) * s - g, y + dy, z0 + b - 0.003], [x0 + (i + 1) * s - g, y + dy, z0 + a], [x0 + i * s + g, y + dy, z0 + a]); a = b; e = b + run * (0.7 + k.rand() * 0.6); } }
}
export interface Finish { wall: Paint; dado?: Paint; dadoAt?: number; rail?: Paint; skirt?: Paint; ceiling?: Paint; beams?: Paint; skip?: string; match?: boolean; board?: number }
/** Nobody lives between walls of bare concrete. Said to be stone and no more than that, a wall in a house is plastered. */
export const plastered = (p: Paint): Paint => p.m === M.stone && !p.v ? { ...p, v: 3 } : p;
/** The four walls and the lid, seen from within. */
export function lining(k: Kit, b: Box, y: number, h: number, gaps: readonly Gap[], f: Finish) {
  const dado = f.dado ? f.dadoAt ?? 0.95 : 0;
  for (const s of ['w', 'e', 'n', 's'] as const) {
    if (f.skip?.includes(s)) continue; const H = holes(b, gaps, s, true);
    side(k, b, s, y, true, (k, L) => {
      k.ground(y, 0.5, 0.72); plain(k, plastered(f.wall), L, dado, h, H);
      if (f.dado) { const low = H.filter(o => o.y < dado); if (f.match === false) plain(k, f.dado, L, 0, dado, low, { z: 0.004 }); else { const n = Math.round(L / (f.board ?? 0.16)), edges = low.flatMap(o => [o.x, o.x + o.w]); for (let i = 0; i < n; i++) { const a = L * i / n + 0.004, e = L * (i + 1) / n - 0.004, xs = [a, ...edges.filter(x => x > a + 0.004 && x < e - 0.004).sort((p, q) => p - q), e]; k.paint(f.dado); for (let j = 0; j + 1 < xs.length; j++) { const x0 = xs[j], x1 = xs[j + 1], m = (x0 + x1) / 2, o = low.find(o => m > o.x && m < o.x + o.w); if (!o) card(k, x0, 0, x1, dado, 0.008); else { if (o.y > 0.05) card(k, x0, 0, x1, o.y, 0.008); if (o.y + o.h < dado) card(k, x0, o.y + o.h, x1, dado, 0.008); } } } k.paint({ c: mix(f.dado.c, 0x0c0a08, 0.55), m: M.wood, vary: 0 }); for (const [p, q] of gapless(0, L, low)) card(k, p, 0, q, dado, 0.002); for (const o of low) if (o.y > 0.05) card(k, o.x, 0, o.x + o.w, o.y, 0.002); }
        k.paint(f.rail ?? f.dado); for (const [p, q] of gapless(0, L, low)) bar(k, p, q, dado - 0.03, dado + 0.03, 0, 0.03, 'blr'); }
      k.paint(f.skirt ?? f.rail ?? f.dado ?? P.cream); for (const [p, q] of gapless(0, L, H.filter(o => o.y < 0.05))) bar(k, p, q, 0, 0.11, 0, 0.022, 'blrd'); k.noGround();
    });
  }
  if (!f.skip?.includes('u')) { const c = f.ceiling ?? tint(P.cream, 0xcfc4aa), n = Math.max(1, Math.round((b.z1 - b.z0) / 0.3)); for (let i = 0; i < n; i++) { const z0 = b.z0 + (b.z1 - b.z0) * i / n, z1 = b.z0 + (b.z1 - b.z0) * (i + 1) / n; k.paint(c).quad([b.x0, y + h, z0 + 0.004], [b.x1, y + h, z0 + 0.004], [b.x1, y + h, z1 - 0.004], [b.x0, y + h, z1 - 0.004]); } k.paint({ c: mix(c.c, 0x100c0a, 0.6), m: M.wood, vary: 0 }).quad([b.x0 - 0.1, y + h + 0.012, b.z0 - 0.1], [b.x1 + 0.05, y + h + 0.012, b.z0 - 0.1], [b.x1 + 0.05, y + h + 0.012, b.z1 + 0.1], [b.x0 - 0.1, y + h + 0.012, b.z1 + 0.1]); }
}
/** What somebody over by the ferry sees through the glass before the room itself has been fetched: plain walls a hand behind the real ones, which cover them when they come. */
export function shell(k: Kit, room: Box, y: number, h: number, gaps: readonly Gap[], paint: Paint, floor: Paint, stock?: (k: Kit, L: number) => void) {
  const wall = plastered(paint), t = 0.05, up = h + 0.03, b: Box = { x0: room.x0, x1: room.x1 + t, z0: room.z0 - t, z1: room.z1 + t }; k.ground(y, 0.6, 0.7).openSky(0.3);
  for (const s of ['n', 's', 'e'] as const) side(k, b, s, y, true, (k, L) => { plain(k, wall, L, -0.04, up, holes(b, gaps, s, true), { raw: true }); if (s === 'e') stock?.(k, L); });
  lay(k.paint(floor), b.x0, b.z0, b.x1, b.z1, y - 0.035); k.paint(wall).quad([b.x0, y + up, b.z0], [b.x1, y + up, b.z0], [b.x1, y + up, b.z1], [b.x0, y + up, b.z1]).openSky(1).noGround();
}
export function gapless(a: number, b: number, hs: readonly Hole[]): [number, number][] { const out: [number, number][] = []; let at = a; for (const o of [...hs].sort((p, q) => p.x - q.x)) { if (o.x > at + 0.01) out.push([at, Math.min(o.x, b)]); at = Math.max(at, o.x + o.w); } if (at < b - 0.01) out.push([at, b]); return out; }
/** Boards round an opening on the room's side. */
export function architrave(k: Kit, paint: Paint, o: Hole, w = 0.09, d = 0.022, sill = true) {
  k.paint(paint); const x1 = o.x + o.w, y1 = o.y + o.h; bar(k, o.x - w, o.x, o.y, y1, 0, d, 'bud'); bar(k, x1, x1 + w, o.y, y1, 0, d, 'bud'); bar(k, o.x - w - 0.015, x1 + w + 0.015, y1, y1 + w, 0, d + 0.008, 'b'); if (sill && o.y > 0.05) { bar(k, o.x - w - 0.04, x1 + w + 0.04, o.y - 0.03, o.y, 0, 0.09, 'b'); bar(k, o.x - w, x1 + w, o.y - 0.1, o.y - 0.03, 0, d, 'bu'); }
}
/** Cut every opening through: the thickness, the boards inside, and a window you can see out of. */
export function pierce(k: Kit, b: Box, y: number, thick: number, gaps: readonly Gap[], opt: { jamb: Paint; inner: Paint; frame?: Paint; nx?: number; ny?: number; sash?: (g: Gap) => { nx?: number; ny?: number; up?: number } | null } ) {
  for (const g of gaps) {
    const o = hole(b, g); side(k, b, g.s, y, false, k => { reveal(k, opt.jamb, o, thick, g.y < 0.05 ? 'd' : ''); if ((g.kind ?? (g.y < 0.05 ? 'door' : 'window')) === 'window') { const s = opt.sash ? opt.sash(g) : {}; if (s) sash(k, opt.frame ?? opt.jamb, o, { nx: s.nx ?? opt.nx ?? 2, ny: s.ny ?? opt.ny ?? 2, z: -thick * 0.42, deep: true }); } });
    side(k, inset(b, thick), g.s, y, true, k => architrave(k, opt.inner, hole(inset(b, thick), g, true)));
  }
}

/** Boards over every way in, from outside. */
export function shutUp(k: Kit, b: Box, y: number, gaps: readonly Gap[]) {
  for (const g of gaps) { const o = hole(b, g); side(k, b, g.s, y, false, k => { const n = Math.max(3, Math.round(o.h / 0.26)); for (let i = 0; i < n; i++) { if (k.rand() < 0.07) continue; k.at(o.x + o.w / 2, o.y + (i + 0.5) * o.h / n, 0.035 + (i % 2) * 0.012, 0, k => { k.roll((k.rand() - 0.5) * 0.05).paint(k.rand() < 0.25 ? P.pale : P.pier); bar(k, -o.w / 2 - 0.12 - k.rand() * 0.08, o.w / 2 + 0.12 + k.rand() * 0.08, -o.h / n * 0.44, o.h / n * 0.44, 0, 0.022, 'b'); }); } }); }
}

/** A room that daylight has been let into. */
export interface Lit extends Box { y: number; h: number; base?: number; gain?: number; panes: { at: V3; n: V3; a: number }[] }
const INWARD: Record<Side, V3> = { w: [1, 0, 0], e: [-1, 0, 0], n: [0, 0, 1], s: [0, 0, -1] };
export const pane = (b: Box, g: Gap, y: number, k = 1): Lit['panes'][number] => ({ at: middle(b, g, y), n: INWARD[g.s], a: g.w * g.h * k });
/** Let the windows decide how much sky each surface gets, and corners how little. */
export function daylight(m: Mesh, rooms: readonly Lit[]): Mesh {
  const e = 0.012; for (let i = 0, n = m.position.length / 3; i < n; i++) {
    const x = m.position[i * 3], y = m.position[i * 3 + 1], z = m.position[i * 3 + 2]; for (const r of rooms) {
      if (x < r.x0 - e || x > r.x1 + e || z < r.z0 - e || z > r.z1 + e || y < r.y - 0.05 || y > r.y + r.h + e) continue;
      const nx = m.normal[i * 4] / 127, ny = m.normal[i * 4 + 1] / 127, nz = m.normal[i * 4 + 2] / 127; let s = r.base ?? 0.12;
      for (const p of r.panes) { const dx = x - p.at[0], dy = y - p.at[1], dz = z - p.at[2], d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-3, out = Math.max(0.06, (dx * p.n[0] + dy * p.n[1] + dz * p.n[2]) / d), face = clamp(0.5 - 0.5 * (dx * nx + dy * ny + dz * nz) / d, 0.12, 1); s += (r.gain ?? 1.5) * p.a * out * face / (Math.PI * d2 * 0.55 + p.a); }
      m.aux[i * 4 + 3] = Math.round(clamp(s, 0, 1) * 255); break;
    }
  }
  return m;
}
/** Light lying under the street lamps, painted into the ground, since the whole hill can be seen at once and only eight lamps can ever really be lit. */
export function pools(m: Mesh, much = 0.055, reach = 5.4): Mesh {
  const at = m.lights.filter(l => l.r >= 12).map(l => l.at), p = m.position, best = new Float32Array(p.length / 3), up = (v: number) => m.normal[v * 4 + 1] > 112;
  for (let t = 0; t < m.index.length; t += 3) { const v = [m.index[t], m.index[t + 1], m.index[t + 2]]; if (!v.every(up)) continue; const far = Math.max(...v.map((a, i) => { const b = v[(i + 1) % 3]; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 2] - p[b * 3 + 2]); })); if (far > 5) continue;
    for (const a of v) for (const [x, y, z] of at) { const h = y - p[a * 3 + 1], q = clamp(1 - Math.hypot(p[a * 3] - x, p[a * 3 + 2] - z) / reach, 0, 1); if (h > 1 && h < 8) best[a] = Math.max(best[a], q * q * (3 - 2 * q)); } }
  // A little warmer too, as if the lamp had been at it for years.
  best.forEach((q, a) => { if (!q) return; m.aux[a * 4 + 1] = Math.max(m.aux[a * 4 + 1], Math.round(255 * much * q)); for (const [j, w] of [0.05, -0.03, -0.2].entries()) m.color[a * 4 + j] = clamp(m.color[a * 4 + j] * (1 + w * q), 0, 255); });
  return m;
}
/** Block walking along the walls of a box, leaving its doors. */
export function fence(k: Kit, b: Box, y: number, h: number, gaps: readonly Gap[], thick = 0.24, skip = '') {
  for (const s of ['w', 'e', 'n', 's'] as const) { if (skip.includes(s)) continue; for (const [p, q] of gapless(0, span(b, s), holes(b, gaps, s).filter((_, i) => gaps.filter(g => g.s === s)[i].y < 0.4))) side(k, b, s, 0, false, k => k.solid(q - p, thick, (p + q) / 2, -thick / 2, y, h)); }
}

