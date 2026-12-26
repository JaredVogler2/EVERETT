// Routines. A row says what somebody's ordinary week is from some minute on.
// Rows are only ever added, and never with a minute that has already gone, so
// a new job next month cannot change where anybody was last Tuesday.
import { DAY } from '../clock.ts';
import { roll, word } from '../dice.ts';
import { AT, EVERY_DAY, FIRM, hm, SKILL, SPOT_IDS, TIE, WEEKDAYS_ONLY } from './codes.ts';
import { CAUTION, CURIOSITY, TIES_EACH, WARMTH } from './state.ts';
import type { State } from './state.ts';
import { BOAT, BUS, CAR, FOOT, ROAD, STATION_SIDE, trip, YARD_SIDE } from './travel.ts';

export const R_PREV = 0, R_FROM = 1, R_HOME = 2, R_PID = 3, R_HOMEPREV = 4;
/** role words | firm << 16 | mode << 21 | early << 24 | flags << 26 */
export const R_JOB = 5;
/** start | end << 11 | days << 23 | how much a body can do << 30 */
export const R_HOURS = 6;
/** work spot | haunt << 6 | haunt minute << 12 | haunt days << 23 */
export const R_PLACE = 7;
export const R_BOSS = 8, R_CARE = 9, R_FRIEND = 10, R_WAITS = 11;
export const SHOPS = 1, OWN = 2, SEEKS = 4, RETIRED = 8, STUDIES = 16, TENDS = 32;
export const NO_FIRM = 31;

/** Midnight tonight. Most changes begin then. */
export const tonight = (t: number): number => (Math.floor(t / DAY) + 1) * DAY;

/** The row that was in force at a minute. 0 before they came. */
export function rowAt(s: State, p: number, t: number): number { const D = s.days; let r = s.people.row[p]; while (r && D.get(r, R_FROM) > t) r = D.get(r, R_PREV); return r; }

// ---- times when somebody was not where their routine says
export const G_PREV = 0, G_FROM = 1, G_UNTIL = 2, G_KIND = 3, G_SPOT = 4, G_EVENT = 5, G_OTHER = 6, G_REACH = 7;
export const ILL = 1, CLINIC = 2, ABSENT = 3, HELD = 4, MOURNING = 5;
export function addGap(s: State, p: number, from: number, until: number, kind: number, spot: number, event: number, other = 0): void {
  if (until <= from) return;
  const G = s.gaps, g = G.add(), prev = s.people.gap[p];
  G.set(g, G_PREV, prev); G.set(g, G_FROM, from); G.set(g, G_UNTIL, until); G.set(g, G_KIND, kind); G.set(g, G_SPOT, spot); G.set(g, G_EVENT, event); G.set(g, G_OTHER, other);
  G.set(g, G_REACH, Math.max(until, prev ? G.get(prev, G_REACH) : 0)); s.people.gap[p] = g;
}
/** The newest gap covering a minute, as far as anybody knew at `known`. */
export function gapAt(s: State, p: number, t: number, known = t): number {
  const G = s.gaps; let g = s.people.gap[p];
  while (g) { if (G.get(g, G_REACH) <= t) return 0; const from = G.get(g, G_FROM); if (from <= t && from <= known && G.get(g, G_UNTIL) > t) return g; g = G.get(g, G_PREV); }
  return 0;
}

// ---- where people go when nobody is making them
type Haunt = [spot: number, from: number, to: number, says: string[]];
const BY_DAY: Haunt[] = [
  [AT.landing, hm(8), hm(15), ['watching the boat come in', 'seeing who gets off', 'fishing off the end']],
  [AT.lanterns, hm(9), hm(16), ['leaning on the lantern rail', 'looking at the water']],
  [AT.fishTables, hm(7), hm(12), ['feeding the gulls', 'arguing about crabs']],
  [AT.square, hm(9), hm(15), ['on the sunny end of the bench', 'sweeping steps nobody asked to have swept', 'playing checkers, both sides']],
  [AT.shelter, hm(8), hm(17), ['sitting in the shelter with no bus in mind']],
  [AT.grocer, hm(9), hm(12), ['talking over the counter at Mabel’s']],
  [AT.hall, hm(10), hm(16), ['trying the hall piano', 'setting out chairs']],
  [AT.kitchen, hm(12, 45), hm(13, 30), ['lunch at the union kitchen']],
  [AT.lampTower, hm(15), hm(18), ['up at the Lamp', 'walking to the Lamp and back']],
  [AT.frontSouth, hm(9), hm(16), ['walking the length of Front Street']],
  [AT.club, hm(10), hm(15), ['watching other people lift']],
];
const BY_NIGHT: Haunt[] = [
  [AT.hall, hm(19), hm(19, 45), ['band night at the hall', 'the choir', 'a meeting about the roof']],
  [AT.club, hm(18, 45), hm(20), ['at the lifting club']],
  [AT.repair, hm(19), hm(20), ['game night at the repair shop']],
  [AT.landing, hm(19), hm(20), ['fishing off the landing']],
  [AT.frontSouth, hm(19, 15), hm(20, 30), ['out on Front Street', 'cards at a friend of a friend’s']],
  [AT.lanterns, hm(18, 45), hm(20), ['down at the lantern rail']],
];
const OUT_THERE: Haunt[] = [[AT.station, hm(9), hm(16), ['on the platform bench', 'counting freight cars', 'at the depot canteen']], [AT.station, hm(18, 45), hm(20, 15), ['at the place past the station', 'the railway social club']]];
const MARSH: Haunt = [AT.marshRow, hm(8), hm(17), ['walking the marsh wall', 'digging a bit of ground on the marsh side']];
const HAUNT = word('haunt'), WHEN = word('haunt.when'), DAYS_OUT = word('haunt.days'), SAYS = word('haunt.says');
const pickHaunt = (s: State, p: number, spot: number, day: boolean, able: boolean): Haunt => {
  const r = roll(100, s.seed, HAUNT, s.lot(p), day ? 1 : 0);
  if (STATION_SIDE[spot] && (r < 70 || !able)) return OUT_THERE[day ? 0 : 1];
  if (spot === AT.marshRow && day && (r < 35 || !able)) return MARSH;
  const l = day ? BY_DAY : BY_NIGHT, h = l[roll(l.length, s.seed, HAUNT, s.lot(p), day ? 3 : 2)];
  // The kitchen is over the water. From the yard bank everything else is.
  if (YARD_SIDE[spot] !== YARD_SIDE[h[0]] && (!able || !day)) return YARD_SIDE[spot] ? [AT.gate, h[1], h[2], ['sitting out by the gate']] : l[0];
  return h;
};
/** Two evenings a week, for people who are at work when the day classes are on. */
const EVENING_CLASS: Haunt = [AT.school, hm(18, 45), hm(18, 55), ['the evening class at the school']];
const LINES = new Map<number, string[]>(); for (const h of [...BY_DAY, ...BY_NIGHT, ...OUT_THERE, MARSH, EVENING_CLASS, [AT.gate, 0, 0, ['sitting out by the gate']] as Haunt]) LINES.set(h[0] * 2 + (h[1] >= hm(18) ? 1 : 0), h[3]);
/** What a person would say they were doing there. */
export const hauntSays = (seed: number, p: number, spot: number, minute: number): string => {
  const l = LINES.get(spot * 2 + (minute >= hm(18) ? 1 : 0)) ?? ['out for some air']; return l[roll(l.length, seed, SAYS, p, spot)];
};

// ---- laying out a household's week
const WHO = new Int32Array(64), AGE = new Int32Array(64), LEAVE = new Int32Array(64), HOMEBY = new Int32Array(64), MODE = new Uint8Array(64);
export const SCHOOL_IN = hm(8, 30), SCHOOL_OUT = hm(15, 10);
/** Where work on your own account gets done. */
export const OWN_SPOT = [0, AT.pump, AT.workshopRow, AT.frontSouth, AT.hall, AT.frontNorth, AT.frontSouth, AT.frontSouth];
/** When the county's courses are held, at the depot end. */
export const COURSE_IN = hm(9), COURSE_OUT = hm(16);
/** What each trade is called while you are still learning it. */
export const LEARNS: Record<number, string> = { [SKILL.airframe]: 'an airframe apprenticeship', [SKILL.engine]: 'an engine apprenticeship', [SKILL.electrical]: 'an electrical apprenticeship', [SKILL.inspect]: 'learning inspection', [SKILL.machine]: 'a machinist’s apprenticeship', [SKILL.paint]: 'a painter’s apprenticeship', [SKILL.stores]: 'learning the stores', [SKILL.care]: 'the nursing course', [SKILL.teach]: 'the teaching course', [SKILL.office]: 'the office course', [SKILL.cook]: 'the cooking course', [SKILL.drive]: 'the driving course', [SKILL.boat]: 'the boat ticket', [SKILL.build]: 'the building course', [SKILL.farm]: 'the growing course', [SKILL.trade]: 'the shopkeeping course', [SKILL.music]: 'the music course' };
export const OWN_SAYS = ['', 'on the plot', 'odd jobs', 'on the stall', 'giving lessons', 'in the shop', 'in the shop', 'in the shop'];

/** The person most worth walking across town for, who lives somewhere else. */
export function closest(s: State, p: number): number {
  const P = s.people, house = P.house[p]; let best = 0, most = 44;
  for (let i = p * TIES_EACH, end = i + TIES_EACH; i < end; i++) {
    const q = P.tTo[i]; if (!q || P.fate[q] || P.house[q] === house) continue;
    const w = P.tWarm[i] + (P.tKind[i] <= TIE.sibling ? 12 : 0) - (P.tStrain[i] >> 1); if (w > most) { most = w; best = q; }
  }
  return best;
}
export function replan(s: State, h: number, from = tonight(s.now)): void {
  const P = s.people, H = s.houses, J = s.posts, home = H.home[h], spot = s.homes.spot[home]; if (!home) return;
  let n = 0; for (let p = H.head[h]; p; p = P.next[p]) { WHO[n] = p; AGE[n++] = s.age(p); }
  // The car goes to whoever would have the worst time without it.
  let driver = 0;
  if (H.car[h]) {
    let worst = -1;
    for (let i = 0; i < n; i++) {
      const j = P.post[WHO[i]]; if (!j || AGE[i] < 17) continue;
      const w = trip(spot, J.spot[j], J.start[j], J.end[j], false, s.mask), need = !w.ok ? 2000 : w.mode === BOAT ? 60 + w.idle : w.mode === BUS ? 40 : 0;
      if (need > worst) { worst = need; driver = WHO[i]; }
    }
  }
  let minder = 0, soonest = 0, by = 9999, youngest = 0, tended = 0;
  for (let i = 0; i < n; i++) {
    const p = WHO[i], j = P.post[p], c = !j && P.course[p] > 0; LEAVE[i] = 9999; HOMEBY[i] = 0; MODE[i] = FOOT;
    if (j || c) { const out = j ? J.end[j] : COURSE_OUT, t = trip(spot, j ? J.spot[j] : AT.station, j ? J.start[j] : COURSE_IN, out, p === driver, s.mask, P.early[p]); LEAVE[i] = t.leave; HOMEBY[i] = t.ok ? t.home : out; MODE[i] = t.ok ? t.mode : BOAT; }
    if (AGE[i] >= 18 && P.limit[p] < 3) { if (!j && !c) { if (!minder || AGE[i] < s.age(minder)) minder = p; } else if (HOMEBY[i] < by) { by = HOMEBY[i]; soonest = p; } }
    if (AGE[i] < 10) youngest = p;                                   // members come lowest number first, so this ends on the last born
    if (P.limit[p] === 3 && AGE[i] >= 18) tended = p;
  }
  const collects = minder || soonest;
  let shopper = minder; if (!shopper) for (let i = 0; i < n; i++) if (AGE[i] >= 17 && (!shopper || HOMEBY[i] < by + 1)) shopper = WHO[i];
  for (let i = 0; i < n; i++) {
    const p = WHO[i], j = P.post[p], a = AGE[i], learns = P.course[p] > 0, taught = learns && !j, own = !j && !taught && P.own[p] ? P.own[p] : 0, firm = j ? J.firm[j] : NO_FIRM;
    let care = 0, waits = P.partner[p] && P.house[P.partner[p]] === h ? P.partner[p] : 0;
    if (a < 10) care = collects; else if (p === collects && youngest) care = youngest; else if (tended && p !== tended && (p === minder || !minder && p === soonest)) care = tended;
    if (!waits) for (let k = 0; k < n; k++) if (WHO[k] !== p && (AGE[k] < 16) !== (a < 16)) { waits = WHO[k]; break; }
    if (!waits && n > 1) waits = WHO[0] === p ? WHO[1] : WHO[0];
    // Somewhere to go that is nobody else's idea.
    const works = j || own || taught, night = j ? J.end[j] > 1200 : false, able = P.limit[p] < 2, day = !works && a >= 18, ht = learns && j ? EVENING_CLASS : pickHaunt(s, p, spot, day || night, able);
    const lonely = n === 1 && a >= 60, keen = lonely ? 5 : works ? 1 + (s.temperOf(p, CURIOSITY) > 6 ? 1 : 0) : a < 10 ? 0 : 2 + (s.temperOf(p, WARMTH) >> 2);
    let on = 0; for (let k = 0; k < keen; k++) on |= 1 << roll(7, s.seed, DAYS_OUT, s.lot(p), k);
    if (ht[0] === AT.kitchen) on &= WEEKDAYS_ONLY; if (ht === EVENING_CLASS) on = P.aim[p] & 1 ? 0b0001010 : 0b0010100;
    const at = ht[1] + roll(Math.max(1, ht[2] - ht[1]), s.seed, WHEN, s.lot(p), day ? 1 : 0);
    const flags = (p === shopper ? SHOPS : 0) | (own ? OWN : 0) | (P.seek[p] ? SEEKS : 0) | (P.retired[p] ? RETIRED : 0) | (a >= 16 && a < 19 && !j && !taught && !P.seek[p] && !P.retired[p] ? STUDIES : 0) | (tended && care === tended ? TENDS : 0);
    const role = j ? J.name[j] : taught ? s.words.id(LEARNS[P.aim[p] - 1] ?? 'a course') : own ? s.words.id(OWN_SAYS[own]) : 0, start = j ? J.start[j] : taught ? COURSE_IN : own ? hm(9) : 0, end = j ? J.end[j] : taught ? COURSE_OUT : own ? hm(16) : 0, days = j ? J.days[j] : taught || own ? WEEKDAYS_ONLY : 0;
    let work = j ? J.spot[j] : taught ? AT.station : own ? OWN_SPOT[own] : 0; if (own && (YARD_SIDE[spot] || STATION_SIDE[spot] || own === 1)) work = spot;
    write(s, p, from, home, role | firm << 16 | MODE[i] << 21 | P.early[p] << 24 | flags << 26, (start | end << 11 | days << 23 | P.limit[p] << 30) >>> 0, work | ht[0] << 6 | at << 12 | on << 23, j ? (s.chief[firm] !== p ? s.chief[firm] : 0) : a >= 3 && a < 19 && (a < 16 || flags & STUDIES) ? s.chief[FIRM.school] : 0, care, a >= 10 ? closest(s, p) : 0, waits);
  }
}
function write(s: State, p: number, from: number, home: number, job: number, hours: number, place: number, boss: number, care: number, friend: number, waits: number): void {
  const D = s.days, B = s.homes, was = s.people.row[p];
  if (was && D.get(was, R_FROM) <= from && D.get(was, R_HOME) === home && D.get(was, R_JOB) === (job | 0) && D.get(was, R_HOURS) === (hours | 0) && D.get(was, R_PLACE) === place && D.get(was, R_BOSS) === boss && D.get(was, R_CARE) === care && D.get(was, R_FRIEND) === friend && D.get(was, R_WAITS) === waits) return;
  const r = D.add(); D.set(r, R_PREV, was); D.set(r, R_FROM, from); D.set(r, R_HOME, home); D.set(r, R_PID, p); D.set(r, R_HOMEPREV, home ? B.row[home] : 0);
  D.set(r, R_JOB, job); D.set(r, R_HOURS, hours); D.set(r, R_PLACE, place); D.set(r, R_BOSS, boss); D.set(r, R_CARE, care); D.set(r, R_FRIEND, friend); D.set(r, R_WAITS, waits);
  s.people.row[p] = r; if (home) B.row[home] = r;
}
/** From this minute they are not in Bellwether. */
export function depart(s: State, p: number): void { write(s, p, s.now, 0, NO_FIRM << 16, 0, 0, 0, 0, 0, 0); }

/** For looking at: a row in plain words. */
export function readRow(s: State, r: number) {
  const D = s.days, job = D.get(r, R_JOB), hours = D.get(r, R_HOURS), place = D.get(r, R_PLACE);
  return {
    from: D.get(r, R_FROM), home: D.get(r, R_HOME), role: s.words.list[job & 65535], firm: job >>> 16 & 31, mode: job >>> 21 & 7, early: job >>> 24 & 3, flags: job >>> 26 & 63,
    start: hours & 2047, end: hours >>> 11 & 4095, days: hours >>> 23 & 127, spot: SPOT_IDS[place & 63], haunt: SPOT_IDS[place >>> 6 & 63], hauntAt: place >>> 12 & 2047, hauntDays: place >>> 23 & 127,
    boss: D.get(r, R_BOSS), care: D.get(r, R_CARE), friend: D.get(r, R_FRIEND), waits: D.get(r, R_WAITS),
  };
}
export { BOAT, BUS, CAR, CAUTION, EVERY_DAY, FOOT, ROAD };
