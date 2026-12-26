// Bellwether as a place. For any minute there has been: what every building,
// boat, street and bench was like, who had it, who was in it, and the event
// that left it so. It is read off the record (walls.ts) and off who was living
// and working where. Nothing here is kept, and asking changes nothing.
import { castId } from '../cast.ts';
import { START, YEAR } from '../clock.ts';
import type { SpotId } from '../places.ts';
import { AT, DO, FIRM, SPOT_IDS } from './codes.ts';
import type { Looker } from './day.ts';
import { OWNED } from './firms.ts';
import { COLORS, DRAWN, FEATURE, FEATURES, HOMES, LOT, LOTS, STREET, streetOf, TREES, USE, USES } from './lots.ts';
import { FIRST, LAST } from './names.ts';
import { R_FROM, R_HOME, R_HOMEPREV, R_JOB, R_PID, R_PLACE, rowAt } from './plan.ts';
import { COT } from './roof.ts';
import { TRADE_IN } from './shops.ts';
import type { State } from './state.ts';
import type { Added, Fabric, Feature, PlaceOwner, PlaceView, StreetView } from './types.ts';
import { blankWall, head, OWNERS_AT, wall } from './walls.ts';
import type { Wall } from './walls.ts';

/** What a year takes off an ordinary house with people in it. How worn a thing looks is counted in these. */
const PLAIN = 165;
/** Which picture a home is, if there is one of it and no other. */
let pictures: Map<number, string> | null = null, mine: Wall | null = null;
const picture = (home: number): string => (pictures ??= new Map(Object.entries(DRAWN).map(([k, h]) => [h, k]))).get(home) ?? '';

/** Who is where at one minute, added up once for every place that is asked about. */
export interface Crowd { t: number; /** what one person is doing, or nothing when nobody is looking in at the windows */ doing: ((p: number) => number) | null; /** by home: who lives there, and how many of them are in it and awake */ lives: Int32Array; awake: Int32Array; /** by firm and spot: who works there, and how many are at it there now. The last row of each firm is all of it. */ hands: Int32Array; busy: Int32Array }
const ROWS = 64, ALL = 63, desk = (firm: number, spot: number): number => firm * ROWS + spot;
/** `only` is one place, when only that one is wanted. */
export function crowd(s: State, look: Looker, t: number, lights = true, only = 0): Crowd {
  const P = s.people, D = s.days, firm = only && only < HOMES ? LOTS[only].firm : -1, c: Crowd = { t, doing: lights ? p => look.one(p, t) & 255 : null, lives: new Int32Array(s.homes.n + 1), awake: new Int32Array(s.homes.n + 1), hands: new Int32Array(32 * ROWS), busy: new Int32Array(32 * ROWS) }; if (lights && !only) look.at(t);
  const add = (p: number): void => {
    const r = rowAt(s, p, t), home = r ? D.get(r, R_HOME) : 0; if (!home) return; const f = D.get(r, R_JOB) >>> 16 & 31; if (only && only < HOMES && f !== firm) return; c.lives[home]++; c.hands[desk(f, ALL)]++; c.hands[desk(f, D.get(r, R_PLACE) & 63)]++;
    if (lights) { const x = look.one(p, t), a = x & 255, spot = x >> 8; if (a === DO.working) { c.busy[desk(f, ALL)]++; c.busy[desk(f, spot)]++; } else if ((a === DO.home || a === DO.caring) && spot === s.homes.spot[home]) c.awake[home]++; }
  };
  if (only > HOMES) for (const p of livedIn(s, only - HOMES, t)) add(p); else if (!only || firm >= 0) for (let p = 1; p <= P.n; p++) add(p); return c;
}
/** Who had this front door at a minute, whoever has been there longest first. */
export function livedIn(s: State, home: number, t: number): number[] {
  const D = s.days, out: number[] = []; for (let r = s.homes.row[home]; r; r = D.get(r, R_HOMEPREV)) { const p = D.get(r, R_PID); if (D.get(r, R_FROM) <= t && rowAt(s, p, t) === r && !out.includes(p)) out.push(p); }
  return out.sort((a, b) => s.people.born[a] - s.people.born[b] || a - b);
}
const there = (s: State, p: number, t: number): boolean => { const r = rowAt(s, p, t); return r > 0 && s.days.get(r, R_HOME) > 0; };

/** 'grocer', or 'home:45', the way it is kept in the record. 0 when there is no such place. */
export function placeNo(s: State, id: string): number {
  if (Object.hasOwn(LOT, id)) return LOT[id]; const m = /^home:(\d+)$/.exec(id), h = m ? Number(m[1]) : Object.hasOwn(DRAWN, id) ? DRAWN[id] : 0; return h > 0 && h <= s.homes.n && s.homes.kind[h] !== COT ? HOMES + h : 0;
}
export const placeId = (place: number): string => place > HOMES ? `home:${place - HOMES}` : LOTS[place]?.id ?? '';

const WORKS = new Set(['works', 'bayFour', 'office', 'slip', 'gate']);
function owned(s: State, place: number, w: Wall, t: number): PlaceView['owner'] {
  const of = (kind: PlaceOwner, who = 0, event = w.ownerBy): PlaceView['owner'] => ({ kind, who, event });
  if (place > HOMES) return w.owner > 0 ? of(w.owner === castId('corvin') ? 'astley' : 'person', w.owner) : of('outside');
  const l = LOTS[place]; if (l.kind === 'play') return w.owner > 0 ? of('county', w.owner) : of('county');
  if (WORKS.has(l.id)) { const v = place === LOT.works ? w : wall(s, LOT.works, t, mine ??= blankWall()); return v.use === USE.used ? of(OWNERS_AT[Math.max(0, v.owner)] as PlaceOwner, 0, v.ownerBy) : of('nobody', 0, v.useBy); }
  if (l.firm < 0 && l.kind === 'shop') return there(s, castId('corvin'), t) ? of('astley', castId('corvin')) : of('outside');
  if (l.firm === FIRM.kitchen) return of('cooperative'); if (l.firm >= 0 && OWNED.has(l.firm) && l.kind === 'shop') return of('person', w.who, w.whoBy); return of('county');
}
function what(s: State, w: Wall, t: number): Added[] {
  const out: Added[] = [], E = s.events; for (let i = 0; i < w.adds; i++) {
    const v = w.add[i * 2], e = w.add[i * 2 + 1], k = FEATURES[v & 31] as Feature, n = v >> 5, at = e ? E.get(e, 0) : START, a: Added = { what: k, event: e, t: at, years: Math.floor((t - at) / YEAR) }, by = e && E.get(e, 1) >>> 16 & 255 ? s.cast.get(E.get(e, 4), 0) : 0;
    if (by) a.by = by; if ((v & 31) === FEATURE.tree) a.name = TREES[n]; else if ((v & 31) === FEATURE.bench && n) { a.name = `${FIRST[s.people.first[n]]} ${LAST[s.people.last[n]]}`; a.of = n; } else if ((v & 31) === FEATURE.swings) a.n = n; out.push(a);
  } return out;
}
/** One place at one minute. */
export function view(s: State, place: number, c: Crowd, whole = true): PlaceView {
  const t = c.t, home = place - HOMES, w = wall(s, place, t), l = home > 0 ? null : LOTS[place], use = USES[w.use] as PlaceView['use'], boards = w.use === USE.boarded || hasBoards(w);
  const hands = (of: Int32Array): number => l!.firm < 0 ? w.who ? 1 : 0 : place === LOT.works ? of[desk(l!.firm, ALL)] : of[desk(l!.firm, l!.spot)] + (place === LOT.ferry ? of[desk(l!.firm, AT.wheelhouse)] : 0);
  const people = home > 0 ? c.lives[home] : w.use === USE.used ? hands(c.hands) : 0, inside = !c.doing ? people : home > 0 ? c.awake[home] : !people ? 0 : l!.firm < 0 ? minding(s, c, w.who) : hands(c.busy);
  const sign = home > 0 ? '' : w.sign ? s.words.list[w.sign] : l!.sign, p = home > 0 ? picture(home) : '', ago = (at: number): number => Math.max(0, Math.floor((t - at) / YEAR)); return {
    id: placeId(place), spot: SPOT_IDS[home > 0 ? s.homes.spot[home] : l!.spot] as SpotId, kind: home > 0 ? 'home' : l!.kind, name: home > 0 ? s.words.list[s.homes.name[home]] : l!.name, ...(p ? { drawn: p } : {}),
    use, since: w.useAt, event: w.useBy, windows: boards ? 'boarded' : inside ? 'lit' : 'dark', people, inside,
    who: !whole ? [] : home > 0 ? livedIn(s, home, t) : w.who && w.use === USE.used && there(s, w.who, t) ? [w.who] : [], whoEvent: w.whoBy, owner: owned(s, place, w, t),
    condition: Math.min(9, Math.floor(w.cond / 1000)), worn: w.use >= USE.building ? 0 : Math.round((9000 - w.cond) / PLAIN), seen: { years: ago(w.careAt), t: w.careAt, event: w.careBy },
    paint: w.color < 0 ? null : { color: COLORS[w.color], years: ago(w.paintAt), t: w.paintAt, event: w.paintBy }, sign: sign && w.use !== USE.never && w.use !== USE.gone ? { text: sign, event: w.signBy } : null, added: what(s, w, t),
    ...(place === LOT.works ? { bays: w.bays & 7, night: w.bays > 7 } : {}), ...(w.trade && w.use === USE.used ? { trade: TRADE_IN[w.trade - 1].say } : {}),
  };
}
/** The three shops with one person in them: whether they are in there now. */
const minding = (s: State, c: Crowd, p: number): number => { const r = rowAt(s, p, c.t); return r && c.doing && c.doing(p) === DO.working ? 1 : 0; };
const hasBoards = (w: Wall): boolean => { for (let i = 0; i < w.adds; i++) if ((w.add[i * 2] & 31) === FEATURE.boards) return true; return false; };

const NAMES: Record<number, string> = { [AT.station]: 'around the station', [AT.marshRow]: 'Marsh Row', [AT.workshopRow]: 'Workshop Row', [AT.frontNorth]: 'Front Street, north', [AT.frontSouth]: 'Front Street, south', [AT.riseFoot]: 'the foot of the Rise', [AT.riseMid]: 'Cooper’s Rise', [AT.riseTop]: 'the top of the Rise', [AT.pump]: 'by the pump house', [AT.gate]: 'the yard side' };
/** Every row of homes in numbers. */
export function streets(s: State, c: Crowd): StreetView[] {
  const B = s.homes, t = c.t, by = new Map<number, StreetView & { sum: number; old: number; low: number }>();
  for (const k of Object.keys(STREET)) by.set(Number(k), { spot: SPOT_IDS[Number(k)] as SpotId, name: NAMES[Number(k)] ?? '', homes: 0, used: 0, empty: 0, boarded: 0, building: 0, people: 0, lit: 0, condition: 0, worn: 0, worst: '', fresh: 0, porches: 0, ramps: 0, trees: 0, tallest: 0, sum: 0, old: 0, low: 9001 });
  for (let h = 1; h <= B.n; h++) {
    if (B.kind[h] === COT) continue; const o = by.get(streetOf(B.spot[h])), w = wall(s, HOMES + h, t); if (!o || w.use === USE.never) continue; o.homes++; if (w.use === USE.building) { o.building++; o.sum += 9000; continue; }
    if (w.use === USE.used) o.used++; else if (w.use === USE.boarded) o.boarded++; else o.empty++; o.people += c.lives[h]; if (c.awake[h] && w.use !== USE.boarded) o.lit++; o.sum += w.cond; o.old += 9000 - w.cond; if (w.cond < o.low) { o.low = w.cond; o.worst = `home:${h}`; } if (t - w.paintAt < 4 * YEAR) o.fresh++;
    for (let i = 0; i < w.adds; i++) { const k = w.add[i * 2] & 31, e = w.add[i * 2 + 1]; if (k === FEATURE.porch) o.porches++; else if (k === FEATURE.ramp) o.ramps++; else if (k === FEATURE.tree) { o.trees++; o.tallest = Math.max(o.tallest, Math.floor((t - s.events.get(e, 0)) / YEAR)); } }
  }
  return [...by.values()].filter(o => o.homes).map(({ sum, old, low, ...o }) => ({ ...o, condition: Math.min(9, Math.floor(sum / o.homes / 1000)), worn: Math.round(old / Math.max(1, o.homes - o.building) / PLAIN), worst: low > 9000 ? '' : o.worst }));
}
/** Everything there is a picture of, and the rest of the homes a street at a time. */
export function fabric(s: State, look: Looker, t: number): Fabric {
  const c = crowd(s, look, t), places: PlaceView[] = []; for (let i = 1; i < LOTS.length; i++) places.push(view(s, i, c)); for (const h of Object.values(DRAWN)) if (h <= s.homes.n && s.homes.kind[h] !== COT) places.push(view(s, HOMES + h, c)); return { t, places, streets: streets(s, c) };
}
/** The homes on one street, in the order they stand, less the ones there is a picture of. */
export function row(s: State, look: Looker, spot: number, t: number, most: number): PlaceView[] {
  const c = crowd(s, look, t), B = s.homes, out: PlaceView[] = [], on = streetOf(spot); for (let h = 1; h <= B.n && out.length < most; h++) if (B.kind[h] !== COT && streetOf(B.spot[h]) === on && !picture(h)) { const v = view(s, HOMES + h, c, false); if (v.use !== 'never') out.push(v); } return out;
}
/** Every line that was ever written about a place, oldest first, as events. */
export function linesOf(s: State, place: number): number[] { const L = s.walls, out: number[] = []; for (let i = head(s, place); i; i = L.get(i, 0)) { const e = L.get(i, 4); if (e && !out.includes(e)) out.push(e); } return out.reverse(); }
