// The town as it stands on the first morning. People, front doors, jobs and
// boats are made together, so nobody is given work they could not get home from.
// The story's own people are seated first and get no favours after that.
import { CAST, KIN, castId } from '../cast.ts';
import type { Principal } from '../cast.ts';
import { DAY, START, YEAR } from '../clock.ts';
import { chance, roll, word } from '../dice.ts';
import { Works } from '../works/index.ts';
import { TRADES } from '../works/types.ts';
import { AT, BODY, DEAD, FIRM, FIRMS, HE, HERE, hm, JOB, NOBODY, PRONOUNS, SHE, SKILL, TIE, WAKE, WANT, WEEKDAYS_ONLY } from './codes.ts';
import { firstNo, lastNo, wellKnown } from './names.ts';
import { family, firstName, hopesFor, make, NAMES_BYTES, nameTaken, pronounFor, rename, skillsFor } from './people.ts';
import { addGap, HELD, replan } from './plan.ts';
import { needs, steady } from './money.ts';
import { fits, openHouse, rentOf } from './roof.ts';
import { BOOKS, DAY_SHIFT, LEARN_SHIFT, NIGHT_SHIFT, PAY, TRADE_ROLE, TRADE_SKILL, TRADE_SPOT, WORKS_TRADE, MON_SAT, SUN_THU, WEEKEND } from './firms.ts';
import { State, TIES_EACH } from './state.ts';
import { both, slot, tie } from './ties.ts';
import { trip, YARD_SIDE } from './travel.ts';
import { morning } from './work.ts';
import { startDiary } from './year.ts';

const HOUSE = word('household'), AGE = word('age'), KIDS = word('children'), PAIR = word('pair'), HOME = word('home'), RENT = word('rent'), WEALTH = word('wealth'), PLACE = word('first home'), JOBS = word('first jobs'), WORKERS = word('who works'), BODIES = word('bodies'), TENURE = word('tenure'), FRIENDS = word('first friends'), CAR = word('car'), OWNER = word('owner'), HAPPY = word('expecting');

/** How many homes in a thousand, what they cost by the month in dollars with two rooms, and how many rooms they tend to have. */
const STREETS: { spot: number; share: number; rent: number; rooms: readonly number[]; roads: readonly string[] }[] = [
  { spot: AT.station, share: 375, rent: 520, rooms: [1, 2, 2, 3, 3, 3, 4, 4, 5, 2], roads: ['Junction Road', 'Cooling Lane', 'Station Terrace', 'Sidings Street', 'Freight Street', 'Signal Court', 'Depot Road', 'Coal Yard Lane'] },
  { spot: AT.marshRow, share: 235, rent: 455, rooms: [1, 2, 2, 2, 3, 3, 3, 4, 2, 3], roads: ['Marsh Row', 'Reed Lane', 'Sluice Cottages', 'Wall End', 'Saltings Road'] },
  { spot: AT.workshopRow, share: 90, rent: 545, rooms: [1, 2, 2, 2, 3, 3, 1, 4, 2, 3], roads: ['Workshop Row', 'Anvil Court', 'Sawpit Lane'] },
  { spot: AT.frontNorth, share: 80, rent: 680, rooms: [1, 1, 2, 2, 3, 3, 2, 4, 2, 3], roads: ['North Front Street', 'Net Lane', 'Schoolhouse Lane'] },
  { spot: AT.frontSouth, share: 80, rent: 655, rooms: [1, 1, 2, 2, 3, 3, 2, 4, 2, 3], roads: ['South Front Street', 'Oar Lane', 'Rope Walk'] },
  { spot: AT.riseMid, share: 42, rent: 830, rooms: [2, 2, 3, 3, 3, 4, 4, 5, 2, 3], roads: ['Cooper’s Rise', 'Orchard Steps'] },
  { spot: AT.gate, share: 30, rent: 385, rooms: [1, 2, 2, 3, 3, 2, 2, 3, 2, 2], roads: ['Yard Cottages', 'Boatbuilders’ Row'] },
  { spot: AT.riseFoot, share: 26, rent: 735, rooms: [2, 2, 3, 3, 4, 2, 3, 3, 2, 4], roads: ['Lower Cooper’s Rise'] },
  { spot: AT.riseTop, share: 20, rent: 980, rooms: [3, 3, 4, 4, 5, 3, 4, 5, 3, 4], roads: ['Lamp Walk'] },
  { spot: AT.pump, share: 14, rent: 610, rooms: [2, 2, 3, 3, 2, 2, 3, 2, 2, 3], roads: ['Pump Court'] },
];
/** What the story calls these places. */
const DOORS: Record<string, string> = { wrenRoom: 'the rooms over the bait shop', gusPorch: 'the house with the porch, Cooper’s Rise', dellPorch: 'the house with the steps, Cooper’s Rise', hall: 'the caretaker’s rooms at the hall', grocer: 'over Mabel’s' };
const skew = (s: State, lo: number, hi: number, key: number, n = 0): number => lo + Math.min(roll(hi - lo + 1, s.seed, AGE, key, n), roll(hi - lo + 1, s.seed, AGE, key, n, 1));

interface Draft { who: number[]; spot: number; rooms: number; wealth: number; name: string; owns: boolean }

export function create(seed: number, target: number): State {
  const s = new State(); s.seed = seed; s.now = START; s.cutAt = START - 2 * YEAR; s.names = new Uint8Array(NAMES_BYTES); s.works = Works.create(seed);
  const P = s.people, born = (age: number, key: number): number => START - age * YEAR - roll(YEAR, seed, AGE, key, 9), drafts: Draft[] = [];

  // ---- the people the story starts with
  let last = 0;
  for (const c of CAST) {
    while (last + 1 < c.id) { P.fate[P.add()] = NOBODY; last++; }
    let skills = 0; for (const k of c.skills) skills |= 1 << SKILL[k]; let t = 0; c.temper.forEach((v, i) => { t |= v << i * 4; });
    last = make(s, { born: born(c.age, c.id), pron: PRONOUNS.indexOf(c.pron), first: firstNo(c.first), last: lastNo(c.last), temper: t, skills });
  }
  while (P.n < 63) P.fate[P.add()] = NOBODY;
  for (const k of KIN) { const a = castId(k.a), b = castId(k.b); if (k.kind === 'parent') { if (P.pron[a] === SHE && !P.mother[b]) P.mother[b] = a; else P.father[b] = a; } else if (k.kind === 'partner') { P.partner[a] = b; P.partner[b] = a; } }
  const byHouse = new Map<number, Principal[]>(); for (const c of CAST) { const l = byHouse.get(c.house) ?? []; l.push(c); byHouse.set(c.house, l); }
  const OWNS = new Set(['gus', 'linus', 'mabel', 'corvin', 'hollis', 'imogen', 'walt']);
  for (const [no, list] of [...byHouse].sort((a, b) => a[0] - b[0])) {
    const who = list.map(c => c.id), owns = list.some(c => OWNS.has(c.key));
    if (list[0].key === 'osric') {
      // Seventeen, and not on his own. His mother's mother has the other room.
      const gran = make(s, { born: born(70 + roll(6, seed, AGE, 640), 640), pron: SHE, first: firstName(s, SHE, lastNo('Penn'), 640), last: lastNo('Penn') }), mum = make(s, { born: born(41, 641), pron: SHE, first: firstName(s, SHE, lastNo('Penn'), 641), last: lastNo('Penn'), mother: gran });
      P.fate[mum] = DEAD; P.gone[mum] = START - 1100 * DAY - roll(300 * DAY, seed, AGE, 641, 5); P.mother[who[0]] = mum; who.push(gran); P.retired[gran] = 1;
    }
    drafts.push({ who, spot: AT[list[0].home], rooms: Math.max(1, Math.min(5, who.length < 3 ? who.length + (no % 3 === 0 ? 1 : 0) : who.length - 1)), wealth: owns ? 78 : 22 + roll(40, seed, WEALTH, no), name: DOORS[list[0].home] ?? '', owns });
  }
  let living = 0; for (let p = 1; p <= P.n; p++) if (P.fate[p] === HERE) living++;

  // ---- everybody else
  const grown: number[] = [];
  const adult = (age: number, fam: number, key: number, she = 49): number => { const pron = pronounFor(s, key, she), p = make(s, { born: born(age, key), pron, first: firstName(s, pron, fam, key), last: fam, limit: frail(s, age, key) }); P.skills[p] = skillsFor(s, p, age); living++; return p; };
  const couple = (a: number, b: number, fam: number, key: number): [number, number] => {
    const p = adult(a, fam, key), q = adult(b, chance(55, 100, seed, PAIR, key) ? fam : family(s, key, 7), key + 1, P.pron[p] === SHE ? 8 : P.pron[p] === HE ? 91 : 50); P.partner[p] = q; P.partner[q] = p; return [p, q];
  };
  const brood = (a: number, b: number, fam: number, key: number, most: number): number[] => {
    const kids: number[] = [], young = Math.min(P.born[a] ? Math.floor((START - P.born[a]) / YEAR) : 99, b ? Math.floor((START - P.born[b]) / YEAR) : 99) - 20; if (young < 0) return kids;
    const lo = Math.max(0, young - 19), hi = Math.min(19, young); let age = lo + roll(hi - lo + 1, seed, KIDS, key);
    for (let i = 0; i < most && age >= 0; i++) {
      const pron = pronounFor(s, key * 8 + i + 5), mum = P.pron[a] === SHE || !b ? a : b, dad = mum === a ? b : a, p = make(s, { born: born(age, key * 8 + i + 5), pron, first: firstName(s, pron, fam, key * 8 + i + 5), last: fam, mother: mum, father: dad, limit: frail(s, age, key * 8 + i + 5) });
      P.skills[p] = skillsFor(s, p, age); living++; kids.push(p); age -= 2 + roll(4, seed, KIDS, key, i);
    }
    return kids;
  };
  /** Somebody grown, living elsewhere in town, who could be this person's child. */
  const childOf = (age: number, key: number): number => { for (let k = 0; k < 10 && grown.length; k++) { const c = grown[roll(grown.length, seed, PAIR, key, k + 20)], a = Math.floor((START - P.born[c]) / YEAR); if (!P.mother[c] && !P.father[c] && age - a >= 20 && age - a <= 40) return c; } return 0; };
  for (let j = 0; living < target; j++) {
    const key = 100000 + j * 64, r = roll(100, seed, HOUSE, j), fam = family(s, key); let who: number[], wealth = roll(100, seed, WEALTH, key);
    if (r < 14) { const p = adult(24 + roll(40, seed, AGE, key), fam, key); grown.push(p); who = [p]; }
    else if (r < 26 || r >= 35 && r < 52) {
      const two = r >= 26, a = two ? 52 + roll(32, seed, AGE, key) : skew(s, 66, 91, key), child = chance(68, 100, seed, PAIR, key, 1) ? childOf(a, key) : 0, name = child ? P.last[child] : fam;
      who = two ? [...couple(a, Math.max(48, a - 3 + roll(7, seed, AGE, key, 3) - 3), name, key)] : [adult(a, name, key, 62)];
      if (child) { P[P.pron[who[0]] === HE ? 'father' : 'mother'][child] = who[0]; if (who[1] && P.born[child] - P.born[who[1]] > 18 * YEAR) P[P.pron[who[0]] === HE ? 'mother' : 'father'][child] = who[1]; }
      wealth = Math.min(99, wealth + 12); if (a < 62) for (const p of who) grown.push(p);
    } else if (r < 35) { const a = 23 + roll(35, seed, AGE, key); who = [...couple(a, Math.max(20, a - 3 + roll(7, seed, AGE, key, 3)), fam, key)]; grown.push(...who); }
    else if (r < 82 || r >= 94 && r < 97) {
      const a = 26 + roll(28, seed, AGE, key), [p, q] = couple(a, Math.max(24, a - 4 + roll(8, seed, AGE, key, 3)), fam, key), n = [1, 1, 1, 2, 2, 2, 2, 3, 3, 4][roll(10, seed, KIDS, key, 9)]; who = [p, q, ...brood(p, q, fam, key, n)]; grown.push(p, q);
      if (r >= 94) { const g = Math.min(94, a + 22 + roll(13, seed, AGE, key, 4)), old = adult(g, fam, key + 2, 64); P[P.pron[old] === HE ? 'father' : 'mother'][p] = old; who.push(old); }
    } else if (r < 90) { const p = adult(25 + roll(28, seed, AGE, key), fam, key, 80); who = [p, ...brood(p, 0, fam, key, 1 + roll(3, seed, KIDS, key, 9))]; grown.push(p); wealth = Math.max(0, wealth - 18); }
    else if (r < 94) { who = []; const n = 2 + roll(3, seed, HOUSE, j, 1); for (let i = 0; i < n; i++) { const p = adult(19 + roll(15, seed, AGE, key, i + 4), family(s, key, i + 1), key + i); who.push(p); grown.push(p); } }
    else { const a = 47 + roll(20, seed, AGE, key), pair = chance(60, 100, seed, PAIR, key, 2) ? couple(a, a - 2 + roll(5, seed, AGE, key, 3), fam, key) : [adult(a, fam, key, 70)]; who = [...pair]; const kid = adult(Math.max(19, a - 24 - roll(10, seed, AGE, key, 6)), fam, key + 3); P[P.pron[pair[0]] === HE ? 'father' : 'mother'][kid] = pair[0]; if (pair[1]) P[P.pron[pair[0]] === HE ? 'mother' : 'father'][kid] = pair[1]; who.push(kid); grown.push(kid); }
    drafts.push({ who, spot: -1, rooms: 0, wealth, name: '', owns: false });
  }

  // ---- front doors
  const B = s.homes, scale = target / 2130, empty: number[] = [];
  const door = (spot: number, rooms: number, name: string, key: number): number => {
    const h = B.add(), st = STREETS.find(x => x.spot === spot) ?? STREETS[3]; B.spot[h] = spot; B.rooms[h] = rooms; B.rent[h] = Math.round((st.rent * 100 + (rooms - 2) * 11000) * (92 + roll(17, seed, RENT, key)) / 100); B.day[h] = 1 + roll(28, seed, RENT, key, 1); B.minute[h] = hm(8) + roll(540, seed, RENT, key, 2);
    if (!name) { const road = st.roads[roll(st.roads.length, seed, HOME, key)]; name = `${1 + roll(st.roads.length > 1 ? 96 : 60, seed, HOME, key, 1)} ${road}`; } B.name[h] = s.words.id(name); return h;
  };
  const seated: number[] = []; let n = 0;
  for (const d of drafts) if (d.spot >= 0) seated.push(door(d.spot, d.rooms, d.name, 5000 + n++)); else break;
  const total = Math.ceil((drafts.length - seated.length) * 1.058); let left = total;
  STREETS.forEach((st, i) => { const count = i === STREETS.length - 1 ? left : Math.min(left, Math.round(total * st.share / 992)); left -= count; for (let k = 0; k < count; k++) empty.push(door(st.spot, st.rooms[roll(10, seed, HOME, i, k)], '', (i + 1) * 100000 + k)); });
  const mine = drafts.map((d, i): number => {
    if (i < seated.length) return seated[i];
    // Fourteen doors are looked at. The one that suits best is taken.
    let best = -1, top = -1e9;
    for (let k = 0; k < 14 && empty.length; k++) {
      const e = roll(empty.length, seed, PLACE, i, k), h = empty[e]; if (!fits(B.rooms[h], d.who.length)) continue;
      const v = 40 - Math.abs(Math.floor(B.rent[h] / 1000) - 34 - Math.floor(d.wealth * 7 / 10)) - Math.abs(B.rooms[h] - Math.ceil(d.who.length * 2 / 3)) * 7 + roll(30, seed, PLACE, i, k + 40); if (v > top) { top = v; best = e; }
    }
    if (best < 0) for (let e = 0; e < empty.length && best < 0; e++) if (fits(B.rooms[empty[e]], d.who.length)) best = e;
    if (best < 0) return door(AT.station, 3, '', 990000 + i);
    const h = empty[best]; empty[best] = empty[empty.length - 1]; empty.pop(); return h;
  });
  for (const h of empty) B.empty[h] = START - roll(120 * DAY, seed, RENT, h, 5);
  drafts.forEach((d, i) => { const h = openHouse(s, mine[i], d.who, 0); s.houses.cash[h] = 24000 + Math.floor(d.wealth * d.wealth * 58) + roll(30000, seed, WEALTH, i, 1); });
  // Six cots behind the hall stage.
  for (let k = 0; k < 6; k++) { const h = B.add(); B.spot[h] = AT.hall; B.rooms[h] = 2; B.kind[h] = 1; B.name[h] = s.words.id('a cot at the hall'); B.day[h] = 1; }
  // Who owns them. Astley owns a street here and a street there. The county owns most of the flats by the depot.
  const corvin = castId('corvin'), lords: number[] = []; for (let k = 0; k < 400 && lords.length < Math.ceil(26 * scale); k++) { const i = seated.length + roll(drafts.length - seated.length, seed, OWNER, k), p = drafts[i].who[0]; if (drafts[i].wealth > 62 && s.age(p) > 42 && !lords.includes(p)) lords.push(p); }
  for (let h = 1; h <= B.n; h++) {
    if (B.kind[h]) continue; const r = roll(100, seed, OWNER, h, 1), i = mine.indexOf(h), d = i >= 0 ? drafts[i] : null, far = B.spot[h] === AT.station;
    if (d && (d.owns || i >= seated.length && d.wealth > 48 && r < 44)) { let head = d.who[0]; for (const p of d.who) if (P.born[p] < P.born[head] && s.age(p) < 90 || s.age(head) < 21) head = p; B.owner[h] = head; }
    else B.owner[h] = far ? (r < 62 ? 0 : lords.length && r < 90 ? lords[roll(lords.length, seed, OWNER, h, 2)] : corvin) : r < 60 || !lords.length ? corvin : r < 84 ? lords[roll(lords.length, seed, OWNER, h, 2)] : 0;
  }

  // ---- what each of them is doing with their life
  const pool: number[] = [], bySkill: number[][] = Array.from({ length: 17 }, () => []), H = s.houses;
  for (let p = 1; p <= P.n; p++) {
    if (P.fate[p] !== HERE) continue; const a = s.age(p), h = P.house[p]; if (a < 16) continue;
    if (p > 63 && a >= 62 + roll(8, seed, WORKERS, p) || p < 64 && a > 64 && !CAST[p - 1]?.work) { P.retired[p] = 1; continue; }
    if (a < 24 && !P.skills[p]) P.aim[p] = hopesFor(s, p);
    if (p < 64) { if (p === 35 || p === 36) P.own[p] = 1; if (p === 18) P.own[p] = 2; if (p === 20) P.own[p] = 3; if (p === 26) P.own[p] = 4; continue; }
    if (P.limit[p] === 3 || a < 19 && chance(80, 100, seed, WORKERS, p, 1)) continue;
    const small = s.members(h).some(q => (P.mother[q] === p || P.father[q] === p) && s.age(q) < 5); if (small && P.partner[p] && chance(P.pron[p] === SHE ? 38 : 12, 100, seed, WORKERS, p, 2)) { P.want[p] = WANT.care; continue; }
    if (chance(5, 100, seed, WORKERS, p, 3)) { P.own[p] = 2 + roll(2, seed, WORKERS, p, 4); continue; }
    pool.push(p);
  }
  for (const p of pool) for (let k = 0; k < 17; k++) if (P.skills[p] >> k & 1) bySkill[k].push(p);
  for (let h = 1; h <= H.n; h++) { const i = h - 1, d = drafts[i]; if (!d) continue; const named = d.who.some(p => p < 64); H.car[h] = named ? (d.who.some(p => CAST[p - 1]?.car) ? 1 : 0) : d.who.some(p => s.age(p) >= 18) && chance((B.spot[H.home[h]] === AT.station ? 46 : YARD_SIDE[B.spot[H.home[h]]] ? 50 : 26) + Math.floor(d.wealth / 4), 100, seed, CAR, h) ? 1 : 0; }

  // ---- work, and whether it can be reached
  const J = s.posts, taken = new Uint8Array(P.n + 1), since = (p: number): number => START - Math.floor(roll(Math.max(1, Math.min(22 * 365, Math.max(1, s.age(p) - 18) * 330)), seed, TENURE, p) * roll(100, seed, TENURE, p, 1) / 100) * DAY - DAY * 20;
  const post = (firm: number, role: string, spot: number, start: number, end: number, days: number, wage: number, skill: number, must: boolean): number => { const j = J.add(); J.firm[j] = firm; J.name[j] = s.words.id(role); J.spot[j] = spot; J.start[j] = start; J.end[j] = end; J.days[j] = days; J.wage[j] = wage; J.skill[j] = skill + 1; J.role[j] = must ? 1 : 0; return j; };
  const seat = (j: number, p: number): void => { J.who[j] = p; J.since[j] = since(p); P.post[p] = j; taken[p] = 1; };
  for (const c of CAST) {
    if (!c.work) continue; const w = c.work, f = FIRM[w.firm], trade = w.firm === 'works' ? WORKS_TRADE[w.role] : undefined, days = w.firm === 'crab' || w.firm === 'grocer' || w.firm === 'bait' || w.firm === 'hall' ? MON_SAT : c.key === 'lottie' ? SUN_THU : WEEKDAYS_ONLY;
    const j = post(f, w.role, AT[w.spot], w.start, w.end, days, (PAY[w.role] ?? 2000) * 100, trade ? TRADE_SKILL[trade] : c.skills.length ? SKILL[c.skills[0]] : -1, trade !== undefined || ['pilot', 'driver', 'night nurse', 'teacher', 'cook', 'crabber', 'baker', 'launchman'].includes(w.role));
    if (trade) J.trade[j] = TRADES.indexOf(trade) + 1; seat(j, c.id); if (f !== FIRM.works || c.key === 'hollis') if (!s.chief[f] || c.key === 'hollis' || c.key === 'nell') s.chief[f] = c.id;
  }
  s.chief[FIRM.buses] = 0; s.chief[FIRM.parcels] = 0; s.chief[FIRM.school] = 0; s.chief[FIRM.clinic] = 0; s.chief[FIRM.crab] = 0; s.chief[FIRM.county] = 0;
  const lists: { j: number; order: number }[] = [];
  // The works says how many it wants. One of its inspectors has not been replaced.
  for (const o of s.works.openings(START, [])) {
    let have = 0; const t = TRADES.indexOf(o.trade); for (let j = 1; j <= J.n; j++) if (J.trade[j] === t + 1 && !!J.learner[j] === o.apprentice) have++;
    for (let k = have; k < o.change; k++) {
      const [a, z] = o.apprentice ? LEARN_SHIFT : o.shift === 'night' ? NIGHT_SHIFT : DAY_SHIFT, j = post(FIRM.works, o.apprentice ? `apprentice ${TRADE_ROLE[o.trade]}` : TRADE_ROLE[o.trade], TRADE_SPOT[o.trade], a, z, WEEKDAYS_ONLY, o.wage, TRADE_SKILL[o.trade], !o.apprentice);
      J.trade[j] = t + 1; J.night[j] = o.shift === 'night' ? 1 : 0; J.learner[j] = o.apprentice ? 1 : 0; if (o.trade === 'inspect' && !o.apprentice) { J.open[j] = START - 40 * DAY; continue; } lists.push({ j, order: k });
    }
  }
  BOOKS.forEach(([firm, role, spot, start, end, days, dollars, skill, must, count], b) => {
    // A small town still needs a pilot and a deckhand on each watch. A larger
    // one cannot put a second pilot at the same wheel.
    const f = FIRM[firm], scaled = (b === 0 || BOOKS[b - 1][0] !== firm) && count === 1 && ['parcels', 'county', 'school', 'crab', 'buses', 'grocer'].includes(firm) ? 1 : Math.max(count > 0 && count * scale > 0.4 ? 1 : 0, Math.floor(count * scale + roll(1000, seed, JOBS, b, 77) / 1000));
    const want = spot === 'wheelhouse' || spot === 'launch' ? 1 : spot === 'ferry' || spot === 'bus' && days === WEEKEND ? Math.max(1, scaled) : scaled;
    for (let k = 0; k < want; k++) lists.push({ j: post(f, role, AT[spot], start, end, days, dollars * 100, skill ? SKILL[skill] : -1, must), order: (must ? 1000 : 2000) + roll(900, seed, JOBS, b, k) });
  });
  lists.sort((a, b) => a.order - b.order || a.j - b.j);
  const reach = (p: number, j: number): number => { const h = P.house[p], spot = B.spot[H.home[h]], t = trip(spot, J.spot[j], J.start[j], J.end[j], false, s.mask); if (t.ok) return (J.start[j] - t.leave) + (t.idle >> 1); if (!H.car[h]) return -1; const c = trip(spot, J.spot[j], J.start[j], J.end[j], true, s.mask); return c.ok ? (J.start[j] - c.leave) + 30 : -1; };
  for (const { j } of lists) {
    const need = J.skill[j] - 1, must = J.role[j] === 1, from = need >= 0 && (must || chance(70, 100, seed, JOBS, j)) ? bySkill[need] : pool; let best = 0, top = -1e9;
    for (let k = 0; k < 20 && from.length; k++) {
      const p = from[roll(from.length, seed, JOBS, j, k + 100)]; if (taken[p] || P.limit[p] === 2 && (J.firm[j] === FIRM.crab || J.trade[j])) continue; const way = reach(p, j); if (way < 0 || way > 100) continue;
      const a = s.age(p), v = 60 - (way >> 1) + (need >= 0 && P.skills[p] >> need & 1 ? 25 : 0) - (J.learner[j] ? (a > 22 ? 60 : 0) : 0) - (J.end[j] > 1320 && a > 55 ? 15 : 0) + roll(24, seed, JOBS, j, k + 200); if (v > top) { top = v; best = p; }
    }
    if (!best && must) for (let k = 0; k < 30; k++) { const p = pool[roll(pool.length, seed, JOBS, j, k + 300)], a = s.age(p); if (!taken[p] && P.limit[p] < 2 && a > 22 && reach(p, j) >= 0) { P.skills[p] |= 1 << need; best = p; break; } }
    if (!best && J.learner[j]) for (let k = 0; k < 60 && !best; k++) { const p = pool[roll(pool.length, seed, JOBS, j, k + 400)]; if (!taken[p] && s.age(p) < 24 && reach(p, j) >= 0) best = p; }
    if (best) { seat(j, best); if (J.learner[j]) { P.aim[best] = need + 1; J.since[j] = START - roll(500 * DAY, seed, TENURE, best, 3); } if (!s.chief[J.firm[j]] && !J.trade[j]) s.chief[J.firm[j]] = best; } else { J.open[j] = START - roll(50 * DAY, seed, JOBS, j, 9); }
  }
  s.look(1, false);
  for (const p of pool) if (!taken[p]) { if (chance(74, 100, seed, WORKERS, p, 6)) { s.look(p, true); P.seek[p] = START - roll(220 * DAY, seed, WORKERS, p, 7); } else if (s.age(p) > 55) P.retired[p] = 1; else if (P.partner[p] && s.members(P.house[p]).some(q => s.age(q) < 12)) P.want[p] = WANT.care; else P.own[p] = 2 + roll(2, seed, WORKERS, p, 8); }
  for (let j = 1; j <= J.n; j++) { const f = J.firm[j]; s.aimed[f]++; s.account[f] += J.trade[j] ? 0 : J.wage[j] * 3; }
  FIRMS.forEach((_, f) => { s.level[f] = 1000; });

  // One of the nurses has been on since five this morning, because somebody rang in with a temperature. The story calls him Anders.
  const anders = firstNo('Anders'); for (let j = 1; j <= J.n; j++) {
    const p = J.who[j]; if (J.firm[j] !== FIRM.clinic || J.end[j] !== hm(15) || J.skill[j] !== SKILL.care + 1 || J.spot[j] !== AT.station || p < 64 || P.pron[p] !== HE || s.age(p) > 55 || B.spot[H.home[P.house[p]]] !== AT.station || wellKnown(anders, P.last[p]) || nameTaken(s, anders, P.last[p])) continue;
    rename(s, p, anders); addGap(s, p, START + hm(5), START + hm(19), HELD, AT.station, 0); break;
  }

  // Whoever has been getting by on too little has had help with it for a while.
  for (let h = 1; h <= H.n; h++) if (needs(s, h) + rentOf(s, h) > steady(s, h)) H.help[h] = 1;

  // ---- who knows whom
  for (let p = 1; p <= P.n; p++) {
    if (P.fate[p] !== HERE) continue;
    const m = P.mother[p], f = P.father[p]; for (const q of [m, f]) if (q && P.fate[q] === HERE) both(s, p, q, TIE.parent, 66 + roll(30, seed, FRIENDS, p, q), 64 + roll(34, seed, FRIENDS, p, q, 1), START - roll(9 * DAY, seed, FRIENDS, p, q, 2));
    if (P.partner[p] > p) both(s, p, P.partner[p], TIE.partner, 68 + roll(30, seed, FRIENDS, p, 1), 62 + roll(36, seed, FRIENDS, p, 2));
  }
  const kids = new Map<number, number[]>(); for (let p = 1; p <= P.n; p++) { if (P.fate[p] !== HERE) continue; for (const q of [P.mother[p], P.father[p]]) if (q) { const l = kids.get(q) ?? []; l.push(p); kids.set(q, l); } }
  for (const [, l] of [...kids].sort((a, b) => a[0] - b[0])) for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) both(s, l[i], l[k], TIE.sibling, 58 + roll(34, seed, FRIENDS, l[i], l[k]), 55 + roll(40, seed, FRIENDS, l[i], l[k], 1));
  for (let h = 1; h <= H.n; h++) { const m = s.members(h); for (let i = 0; i < m.length; i++) for (let k = i + 1; k < m.length; k++) if (slot(s, m[i], m[k]) < 0) both(s, m[i], m[k], TIE.housemate, 45 + roll(35, seed, FRIENDS, m[i], m[k]), 42 + roll(40, seed, FRIENDS, m[i], m[k], 1)); }
  for (const k of KIN) { const a = castId(k.a), b = castId(k.b); if (k.kind === 'friend') both(s, a, b, TIE.friend, 72, 74); else if (k.kind === 'colleague') both(s, a, b, TIE.colleague, 60, 54); else if (k.kind === 'rival') { tie(s, a, b, TIE.rival, 34, 26, 48); tie(s, b, a, TIE.rival, 36, 28, 44); } }
  const doors = new Map<number, number[]>(); for (let h = 1; h <= B.n; h++) if (B.house[h]) { const l = doors.get(B.spot[h]) ?? []; l.push(h); doors.set(B.spot[h], l); }
  const ages = new Map<number, number[]>(), hands = new Map<number, number[]>(); for (let p = 1; p <= P.n; p++) { if (P.fate[p] !== HERE) continue; const a = s.age(p); if (a >= 5) { const l = ages.get(a) ?? []; l.push(p); ages.set(a, l); } if (P.post[p]) { const f = J.firm[P.post[p]], l = hands.get(f) ?? []; l.push(p); hands.set(f, l); } }
  for (let p = 1; p <= P.n; p++) {
    if (P.fate[p] !== HERE) continue; const a = s.age(p), spot = B.spot[H.home[P.house[p]]], near = doors.get(spot)!; if (a < 5) continue;
    const mix = (kind: number, base: number, q: number, k: number): void => { if (q && q !== p && slot(s, p, q) < 0) both(s, p, q, kind, base - 6 + roll(22, seed, FRIENDS, p, k, 11), base - 10 + roll(30, seed, FRIENDS, p, k, 12), START - roll(40 * DAY, seed, FRIENDS, p, k, 13)); };
    if (a < 19) { const n = 1 + roll(3, seed, FRIENDS, p, 20); for (let k = 0; k < n; k++) { const l = ages.get(Math.max(5, Math.min(18, a - 1 + roll(3, seed, FRIENDS, p, k, 21)))); if (l) { const q = l[roll(l.length, seed, FRIENDS, p, k, 22)]; if (chance(35, 100, seed, FRIENDS, p, k, 23) || B.spot[H.home[P.house[q]]] === spot) mix(TIE.friend, 60, q, k); } } continue; }
    const crew = P.post[p] ? hands.get(J.firm[P.post[p]])! : null; if (crew) for (let k = 0; k < 2 + roll(2, seed, FRIENDS, p, 30); k++) mix(TIE.colleague, 44, crew[roll(crew.length, seed, FRIENDS, p, k, 31)], k + 40);
    for (let k = 0; k < 1 + roll(2, seed, FRIENDS, p, 32); k++) { const at = near.indexOf(H.home[P.house[p]]), h = near[(at + 1 + roll(4, seed, FRIENDS, p, k, 33)) % near.length], m = s.members(B.house[h]); mix(TIE.neighbour, 40, m[roll(m.length, seed, FRIENDS, p, k, 34)], k + 50); }
    const n = roll(4, seed, FRIENDS, p, 35) + (a > 70 ? 0 : 1);
    for (let k = 0; k < n; k++) {
      const r = roll(100, seed, FRIENDS, p, k, 36); let q = 0;
      if (r < 40 && crew) q = crew[roll(crew.length, seed, FRIENDS, p, k, 37)]; else if (r < 75) { const m = s.members(B.house[near[roll(near.length, seed, FRIENDS, p, k, 38)]]); q = m[roll(m.length, seed, FRIENDS, p, k, 39)]; }
      else if (r < 90) { const f = P.tTo[p * TIES_EACH + roll(TIES_EACH, seed, FRIENDS, p, k, 41)]; if (f) q = P.tTo[f * TIES_EACH + roll(TIES_EACH, seed, FRIENDS, p, k, 42)]; }
      else { const any = near.length ? doors.get(STREETS[roll(STREETS.length, seed, FRIENDS, p, k, 43)].spot) ?? near : near, m = s.members(B.house[any[roll(any.length, seed, FRIENDS, p, k, 44)]]); q = m[roll(m.length, seed, FRIENDS, p, k, 45)]; }
      if (q && Math.abs(s.age(q) - a) < 22 && s.age(q) >= 16) mix(TIE.friend, 60, q, k + 60);
    }
  }

  // ---- the diary, and everybody's ordinary week
  for (let h = 1; h <= H.n; h++) replan(s, h, START - 2 * DAY);
  startDiary(s);
  for (let p = 64; p <= P.n; p++) if (P.fate[p] === HERE && P.pron[p] === SHE && P.partner[p] && s.age(p) > 19 && s.age(p) < 41 && chance(5, 100, seed, HAPPY, p)) s.diary.add(START + DAY + roll(240 * DAY, seed, HAPPY, p, 1), BODY, WAKE.birth, p, P.partner[p], P.rBody[p]);
  for (let j = 1; j <= J.n; j++) if (!J.who[j]) s.diary.add(morning(s, 2 + roll(20, seed, JOBS, j, 500), j), JOB, WAKE.hire, j, 0, J.rev[j]);
  return s;
}
/** Something that does not mend, by age. */
function frail(s: State, age: number, key: number): number {
  const odds = age < 16 ? 1 : age < 40 ? 3 : age < 65 ? 8 : age < 80 ? 24 : 46; if (!chance(odds, 100, s.seed, BODIES, key)) return 0;
  const r = roll(100, s.seed, BODIES, key, 1); return r < 55 ? 1 : r < 86 || age < 66 ? 2 : 3;
}
