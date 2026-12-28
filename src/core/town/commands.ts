// What a scene can do to the town. Everything is looked at first, and a no
// comes with the reason somebody there would give.
import { DAY, dayOf } from '../clock.ts';
import { SPOTS } from '../places.ts';
import type { WorksPolicy } from '../works/types.ts';
import { AT, FIRM, HERE, KIND, NOBODY, SKILL, TIE, weekday } from './codes.ts';
import { FIRST } from './names.ts';
import { ABSENT, addGap, replan } from './plan.ts';
import { crowded, homeSpot, moveTo, setUp } from './roof.ts';
import { THE_WORKS } from './state.ts';
import type { State } from './state.ts';
import { F_EVENT, F_WEIGHT, fact, knows, pass, promise, settle } from './talk.ts';
import { feel, remember, slot, tie } from './ties.ts';
import { BOATS, CALL, FROM_YARD, nightsOf, trip, wayOver, WAYS } from './travel.ts';
import type { TownCommand, TownReply } from './types.ts';
import { badStart, chilled, heldOn, keeper, PLAN, plan, shows, stands, worn } from './orders.ts';
import { FERRY_CHANGE, LAUNCH_CHANGE, principal } from '../cast.ts';
import { declines, leaveJob, mates, muster, ownerGone, place, spoken, staff, worksNews } from './work.ts';
import { die, goAway, party } from './life.ts';
import { clear, paysBack } from './money.ts';
import { clockShort, crossing, timetable, tooFar } from './cross.ts';
import { yard } from './walls.ts';
import { noted } from './trouble.ts';

const no = (why: string): TownReply => ({ ok: false, why });
const yes = (event: number, id?: number): TownReply => id === undefined ? { ok: true, event } : { ok: true, event, id };
const whole = (n: number): boolean => Number.isInteger(n);
const POLICY = new Set(['bays', 'first', 'night', 'owner', 'push', 'ride', 'training', 'upkeep']);
const cents = (n: number): string => `$${Math.floor(Math.abs(n) / 100)}`;

/** What has no business getting as far as the town: numbers it cannot keep, and things that are not words where words should be. */
function nonsense(c: TownCommand): string {
  const l = Object.entries((c ?? {}) as object); if (typeof c?.k !== 'string') return 'That is not something that can be done to a town.';
  for (const [k, v] of l) { if (typeof v === 'number' && !(Math.abs(v) <= 2147483647) && !(k === 'cents' && (v < 0 || c.k === 'loan'))) return 'Nobody here can count that far.'; if (WORDS_IN.has(k) && v !== undefined && typeof v !== 'string') return 'Nothing was said.'; }
  return (c.k === 'cash' || c.k === 'remember') && typeof c.note !== 'string' || (c.k === 'promise' || c.k === 'fact') && typeof c.what !== 'string' ? 'Nothing was said.' : c.k === 'fact' && !Array.isArray(c.seenBy) ? 'Somebody has to have seen it.' : '';
}
const WORDS_IN = new Set(['what', 'note', 'why', 'role', 'key', 'option', 'keeps']);
/** The event of the last decision told under a name, or 0. */
export function chose(s: State, key: string): number { const R = s.roots; for (let i = R[0]; i > 0; i--) if (s.words.list[s.events.get(R[i], 3)].startsWith(key + ' ')) return R[i]; return 0; }
/** Whatever the order does is written down as coming from the decisions it names. */
export function tell(s: State, c: TownCommand): TownReply {
  const odd = nonsense(c); if (odd) return no(odd); const by = c.because ?? []; if (!Array.isArray(by) || by.some(k => typeof k !== 'string')) return no('That is no reason.');
  const l = by.map(k => chose(s, k)); if (l.some(e => !e)) return no('Nobody here remembers deciding that.'); s.since = [...new Set(l)]; s.fresh = s.events.n; const r = carryOut(s, c); s.since = []; return r;
}
function carryOut(s: State, c: TownCommand): TownReply {
  const P = s.people, H = s.houses, known = (p: number): boolean => whole(p) && p > 0 && p <= P.n && P.fate[p] < 3, name = (p: number): string => FIRST[P.first[p]];
  const about = (...l: number[]): string => { for (const p of l) if (!known(p)) return 'Nobody here goes by that number.'; return ''; };
  const live = (...l: number[]): string => { const a = about(...l); if (a) return a; for (const p of l) if (P.fate[p] !== HERE) return P.fate[p] === 1 ? `${name(p)} has died.` : `${name(p)} has left Bellwether.`; return ''; };
  switch (c.k) {
    case 'works': {
      const bad = live(c.by); if (bad) return no(bad); const l = Object.entries(c.set).sort((a, b) => a[0] < b[0] ? -1 : 1); if (!l.length) return no('Nothing was decided.'); if (l.some(([k]) => !POLICY.has(k))) return no('Nobody at the works knows what that means.');
      const set = Object.fromEntries(l) as Partial<WorksPolicy>, open = s.works.open, r = s.works.set(s.now, set, c.by, c.asked === true); if (!r.ok) return no(r.why); const note = l.filter(([, v]) => v !== undefined).map(([k, v]) => `${k} ${v}`).join(', ');
      if (!open && s.works.open) { s.worksOpen = 1; s.worked = dayOf(s.now) - 1; s.worksWhy = s.tell(KIND.opened, [c.by], { spot: AT.gate, say: 'the works is open again', why: [s.worksWhy] }); yard(s, s.worksWhy); staff(s); muster(s, mates(s, ++s.worksRev)); return yes(s.worksWhy); }
      const e = s.tell(KIND.policy, [c.by], { spot: AT.office, say: spoken(note), why: [s.worksWhy] }); s.worksWhy = e; noted(s, note, e); yard(s, e); if (s.works.open) staff(s); return yes(e);
    }
    case 'loan': {
      const bad = live(c.by); if (bad) return no(bad); if (!whole(c.cents) || c.cents <= 0) return no('That is not a sum of money.'); const h = P.house[c.by]; if (H.cash[h] < c.cents) return no(`${name(c.by)} does not have ${cents(c.cents)}.`);
      const r = s.works.loan(s.now, c.cents, c.by); if (!r.ok) return no(r.why); H.cash[h] -= c.cents; s.account[THE_WORKS] += c.cents; const e = s.tell(KIND.gave, [c.by], { spot: AT.office, n: c.cents, say: 'lent to the works' }); worksNews(s, []); return yes(e);
    }
    case 'promise': { const bad = live(c.from, c.to); if (bad) return no(bad); if (c.from === c.to) return no('Nobody can promise that to themselves.'); if (!whole(c.due) || c.due <= s.now) return no('That is already past.'); if (!c.what.trim()) return no('Nothing was said.'); const v = promise(s, c.from, c.to, c.what.trim().slice(0, 120), c.due); return yes(s.vows.event[v], v); }
    case 'settle': { if (!whole(c.promise) || c.promise < 1 || c.promise > s.vows.n) return no('No such promise was made.'); if (s.vows.state[c.promise]) return no(s.vows.state[c.promise] === 1 ? 'That one was kept.' : 'It is too late for that.'); if (c.kept && s.vows.cents[c.promise]) { const bad = paysBack(s, c.promise); if (bad) return no(bad); } return yes(settle(s, c.promise, c.kept), c.promise); }
    case 'fact': { const bad = about(c.subject) || live(...c.seenBy); if (bad) return no(bad); if (!c.what.trim() || !whole(c.value)) return no('Nothing to know there.'); const e = s.tell(KIND.told, [c.subject, ...c.seenBy.filter(p => p !== c.subject)].slice(0, 12), { spot: P.fate[c.subject] === HERE ? homeSpot(s, P.house[c.subject]) : undefined, say: c.what.trim() }), f = fact(s, c.subject, c.what.trim().slice(0, 80), c.value, e, 8, c.seenBy); return yes(e, f); }
    case 'tell': {
      const bad = live(c.from, c.to); if (bad) return no(bad); if (c.from === c.to) return no('They know already.'); if (!whole(c.fact) || c.fact < 1 || c.fact > s.facts.n) return no('There is no such thing to tell.'); const i = knows(s, c.from, s.facts.get(c.fact, F_EVENT)); if (i < 0) return no(`${name(c.from)} does not know that.`);
      if (c.sure !== undefined && !(c.sure >= 0 && c.sure <= 100)) return no('Nobody can be that sure.');
      if (c.spot !== undefined && (typeof c.spot !== 'string' || !Object.hasOwn(AT, c.spot))) return no('There is no such place.');
      const f = P.bFact[i], confidence = c.sure === undefined ? undefined : Math.min(P.bSure[i], Math.round(c.sure));
      const sure = pass(s, c.from, c.to, f, confidence, c.spot === undefined ? 0 : 1);
      const spot = c.spot === undefined ? homeSpot(s, P.house[c.from]) : AT[c.spot];
      const e = s.tell(KIND.told, [c.from, c.to], { spot, n: f, say: sure ? '' : 'heard it before', why: [s.facts.get(f, F_EVENT)] });
      if (s.facts.get(f, F_WEIGHT) > 0) feel(s, c.to, c.from, 1, 1);
      return yes(e, f);
    }
    case 'feel': { const bad = live(c.who, c.about); if (bad) return no(bad); if (c.who === c.about) return no('Not about themselves.'); for (const v of [c.trust, c.warmth, c.strain]) if (v !== undefined && !(v >= -100 && v <= 100)) return no('Nobody changes that much in a day.'); if (slot(s, c.who, c.about) < 0) tie(s, c.who, c.about, TIE.acquaintance, 40, 30); feel(s, c.who, c.about, Math.round(c.trust ?? 0), Math.round(c.warmth ?? 0), Math.round(c.strain ?? 0)); return yes(s.tell(KIND.met, [c.who, c.about], { n: Math.round((c.warmth ?? 0) + (c.trust ?? 0) - (c.strain ?? 0)) })); }
    case 'late': { const bad = live(c.who); if (bad) return no(bad); if (!whole(c.minutes) || c.minutes < 1 || c.minutes > 1440) return no('That is not late, it is another day.'); const j = P.post[c.who]; if (!j) return no(`${name(c.who)} has nowhere to be late for.`); P.late[c.who] = Math.min(12, P.late[c.who] + 1); const boss = s.chief[s.posts.firm[j]], q = c.keeps === undefined ? 0 : keeper(s, c.who, c.keeps), e = s.tell(KIND.late, [...new Set([c.who, q, boss])].filter(p => p), { spot: s.posts.spot[j], n: c.minutes, say: c.why ?? '' }); if (boss !== c.who) feel(s, boss, c.who, -2, 0, 2);
      if (q) { feel(s, q, c.who, -4, -3, 8); remember(s, q, e, -34, c.who); heldOn(s, q, s.posts.spot[j], c.minutes, e, c.who); worn(s, q, c.who, e, c.minutes); } if (c.first) { remember(s, c.who, e, -30, boss); badStart(s, c.who, e); } return yes(e); }
    case 'absent': { const bad = live(c.who); if (bad) return no(bad); if (!(c.at in SPOTS)) return no('Nobody knows where that is.'); if (!whole(c.until) || c.until <= s.now || c.until > s.now + 60 * DAY) return no('They have to come back some time in the next two months.'); const e = s.tell(KIND.met, [c.who], { spot: AT[c.at], n: c.until, say: 'away' }); addGap(s, c.who, s.now, c.until, ABSENT, AT[c.at], e); return yes(e); }
    case 'hire': {
      const bad = live(c.who); if (bad) return no(bad); if (!(c.firm in FIRM)) return no('There is no such firm.'); if (!(c.spot in SPOTS)) return no('Nobody knows where that is.'); const age = s.age(c.who); if (age < 14) return no(`${name(c.who)} is ${age}.`); if (!whole(c.start) || !whole(c.end) || c.start < 0 || c.start >= 1440 || c.end <= c.start || c.end - c.start > (c.firm === 'crossing' || c.spot === 'bus' ? 720 : 960)) return no('Nobody works those hours.'); if (!whole(c.wage) || c.wage < 0) return no('That is not a wage.');
      if (c.firm === 'works' && !s.works.open) return no('The works is shut.'); if (c.firm === 'crossing' && wayOver(s.mask) !== BOATS) return no('There is no ferry to work on.'); const h = P.house[c.who], t = trip(homeSpot(s, h), AT[c.spot], c.start, c.end, H.car[h] > 0, s.mask); if (!t.ok) return no(`${name(c.who)} could not get there and home again. ${['No boat fits those hours.', '', 'Nobody answers the boat that late.', 'There is one bus a day.'][wayOver(s.mask)]}`);
      const change = c.spot === 'wheelhouse' ? FERRY_CHANGE : c.spot === 'launch' ? LAUNCH_CHANGE : 0;
      if (c.start < change && c.end > change) return no('That would put two people at the wheel.');
      let d = dayOf(s.now) + 1; while (weekday(d) > 4) d++; const { e, j } = place(s, c.who, FIRM[c.firm], c.role.trim().slice(0, 40) || 'hand', AT[c.spot], c.start, c.end, c.wage, c.apprentice === true, d * DAY); return yes(e, j);
    }
    case 'quit': { const bad = live(c.who); if (bad) return no(bad); if (!P.post[c.who]) return P.coming[c.who] ? yes(declines(s, c.who)) : no(`${name(c.who)} has no job to leave.`); const e = leaveJob(s, c.who, 'quit', []); ownerGone(s, c.who, e); return yes(e); }
    case 'retire': { const bad = live(c.who); if (bad) return no(bad); if (P.retired[c.who]) return no(`${name(c.who)} stopped a while ago.`); if (P.post[c.who]) { const e = leaveJob(s, c.who, 'retired', []); ownerGone(s, c.who, e); return yes(e); } if (P.coming[c.who]) declines(s, c.who); s.look(c.who, false); P.retired[c.who] = 1; P.own[c.who] = 0; replan(s, P.house[c.who]); return yes(s.tell(KIND.retired, [c.who], { spot: homeSpot(s, P.house[c.who]) })); }
    case 'die': { const bad = live(c.who); if (bad) return no(bad); if (!(c.spot in SPOTS)) return no('Nobody knows where that is.'); return yes(die(s, c.who, AT[c.spot])); }
    case 'leave': { const bad = live(c.who); if (bad) return no(bad); return yes(goAway(s, [c.who], '', [])); }
    case 'house': {
      const bad = live(c.who); if (bad) return no(bad); const B = s.homes; if (!whole(c.home) || c.home < 1 || c.home > B.n) return no('There is no such address.'); const h = P.house[c.who], age = s.age(c.who); if (H.home[h] === c.home) return no(`${name(c.who)} lives there.`); if (B.house[c.home]) return no('Somebody lives there.'); if (age < 16) return no(`${name(c.who)} is ${age}.`);
      // Their partner comes too, and any child who would be left behind with nobody.
      const who = party(s, c.who); if (crowded(B.rooms[c.home], who.length)) return no(`There is no room there for ${who.length}.`); if (!who.includes(B.owner[c.home]) && H.cash[h] < B.rent[c.home] && !B.kind[c.home]) return no(`The rent is ${cents(B.rent[c.home])} a month and ${name(c.who)} has not got the first.`);
      if (who.length === H.size[h]) moveTo(s, h, c.home, []); else setUp(s, who, c.home, []); const e = lastEvent(s, c.who); for (const p of who) { P.why[p] = e; tooFar(s, p, e); } return yes(e);
    }
    case 'cash': { const bad = live(c.who); if (bad) return no(bad); const h = P.house[c.who]; if (!whole(c.cents) || !c.cents) return no('That is not a sum of money.'); if (H.cash[h] + c.cents < 0) return no(`${name(c.who)} does not have ${cents(c.cents)}.`); H.cash[h] += c.cents; s.account[s.account.length - 2] -= c.cents; const e = s.tell(KIND.gave, [c.who], { spot: homeSpot(s, h), n: c.cents, say: c.note.trim().slice(0, 80) }); if (c.cents > 0) clear(s, h); return yes(e); }
    case 'evidence': { const bad = live(c.by); if (bad) return no(bad); if (!whole(c.n) || c.n < 1 || c.n > 2000) return no('Nobody will believe that number.'); const k = ['counted', 'left behind', 'late', 'petition'].indexOf(c.crossing); if (k < 0) return no('That does not say anything about the crossing.'); const e = s.tell(KIND.told, [c.by], { spot: AT.landing, n: c.n, say: c.crossing === 'petition' ? 'a petition for the crossing' : `${c.crossing}, at the landing` }); s.asking[k] = Math.min(400, s.asking[k] + (k === 3 ? c.n : Math.min(60, c.n))); let i = 4; while (i < 24 && s.asking[i]) i++; if (i < 24) s.asking[i] = e; return yes(e); }
    case 'sailing': { const bad = live(c.by); if (bad) return no(bad); if (wayOver(s.mask) !== BOATS) return no('No ferry runs any more.'); const i = FROM_YARD.indexOf(c.at as 400); if (i < 0) return no('No boat has ever left at that time.'); if ((s.mask >> i & 1) === (c.running ? 1 : 0)) return no(c.running ? `The ${clockShort(c.at)} runs already.` : `There is no ${clockShort(c.at)} as it is.`); if (!c.running && (i === 0 || i === 1 || i === 4) && [0, 1, 4].filter(k => s.mask >> k & 1).length < 2) return no('There has to be a boat in the morning and a boat at night.'); return yes(timetable(s, i * 2 + (c.running ? 1 : 0), 0, c.by)); }
    case 'crossing': {
      const bad = live(c.by); if (bad) return no(bad); const way = WAYS.indexOf(c.way), n = c.nights ?? 0; if (way < 0) return no('Nobody has ever got over that way.'); if (!whole(n) || n < 0 || n > 7) return no('There are seven nights in a week.');
      let had = 0; for (let k = 0; k < 7; k++) had += nightsOf(s.mask) >> k & 1; if (wayOver(s.mask) === way && (way !== CALL || had === n)) return no(way === BOATS ? 'The boats run already.' : 'That is how it is now.'); return yes(crossing(s, way, n, c.by));
    }
    case 'lets': { if (!whole(c.until)) return no('That is already past.'); const r = s.works.lets(s.now, c.until); if (!r.ok) return no(r.why); const by = s.chief[FIRM.works]; return yes(s.tell(KIND.works, by && s.here(by) ? [by] : [], { spot: AT.office, n: dayOf(c.until), say: 'the bank will wait for its money' })); }
    case 'keeps': { const bad = live(c.who); if (bad) return no(bad); if (!whole(c.until) || c.until <= s.now) return no('That is already past.'); const j = P.post[c.who]; if (!j) return no(`${name(c.who)} has no work to keep.`); s.posts.given[j] = Math.max(s.posts.given[j], Math.min(c.until, 2147483647)); return yes(s.posts.why[j], j); }
    case 'stay': { const bad = live(c.who); if (bad) return no(bad); if (!whole(c.until) || c.until <= s.now) return no('That is already past.'); P.stay[c.who] = Math.min(c.until, 2147483647); return yes(s.tell(KIND.met, [c.who], { spot: homeSpot(s, P.house[c.who]), n: P.stay[c.who], say: 'means to stay' })); }
    case 'chose': {
      const bad = live(c.who); if (bad) return no(bad);
      // The first space in the record separates the key from its answer.
      if (!/^[a-z0-9]+\/[a-z0-9-]+$/i.test(c.key ?? '') || !c.option?.trim() || c.key.length + c.option.length > 60) return no('Nobody knows what was decided.');
      const R = s.roots; if (R[0] >= R.length - 1) return no('That is as much as anybody can keep in mind.');
      const e = s.tell(KIND.chose, [c.who], { spot: s.spotOf(c.who), say: `${c.key} ${c.option.trim()}` }); R[++R[0]] = e; return yes(e);
    }
    case 'held': { const bad = live(c.by); if (bad) return no(bad); if (!whole(c.minutes) || c.minutes < 0 || c.minutes > 30 || !c.minutes && c.what !== 'bus') return no('Nothing stands that long.'); if (wayOver(s.mask) !== BOATS) return no('No ferry runs any more.'); if (!whole(c.at) || c.at < s.now % DAY - 60) return no('That one went a while ago.'); const e = stands(s, c.by, c.what === 'bus', c.at, c.minutes); return e ? yes(e) : no('Nothing goes at that time.'); }
    case 'comes': {
      const bad = live(c.to); if (bad) return no(bad); if (!whole(c.on) || c.on <= s.now) return no('That is already past.'); const kind = c.as === 'family' ? PLAN.family : c.as === 'child' ? PLAN.child : c.as === 'sweetheart' ? PLAN.sweetheart : 0; if (!kind || !c.note?.trim()) return no('Nobody said who was coming.');
      if (c.who !== undefined) { if (!whole(c.who) || !principal(c.who) || !(c.who <= P.n)) return no('Nobody here has heard of them.'); if (P.fate[c.who] !== NOBODY) return no(`${principal(c.who)!.first} has been here already.`); } else if (kind === PLAN.child) return no('Nobody said who was coming.');
      if (kind === PLAN.sweetheart && P.partner[c.to]) return no(`${name(c.to)} has somebody.`); const e = s.tell(KIND.told, [c.to], { spot: homeSpot(s, P.house[c.to]), n: c.on, say: c.note.trim().slice(0, 120) }); return yes(e, plan(s, kind, c.who ?? 0, c.to, c.on, e, c.brings ? 1 : 0, whole(c.stay ?? 0) ? c.stay ?? 0 : 0, c.note.trim().slice(0, 120)));
    }
    case 'wont': { const bad = live(c.to); if (bad) return no(bad); if (!whole(c.on) || c.on <= s.now) return no('That is already past.'); if (!c.note?.trim()) return no('Nothing was said.'); if (c.who !== undefined && (!whole(c.who) || !principal(c.who) || !(c.who <= P.n) || P.fate[c.who] !== NOBODY)) return no('Nobody here was expecting them.'); return yes(0, plan(s, PLAN.wont, c.who ?? 0, c.to, c.on, s.since[0] ?? 0, c.brings ? 1 : 0, 0, c.note.trim().slice(0, 120))); }
    case 'born': { const p = whole(c.who) ? principal(c.who) : undefined; if (!p || P.fate[c.who] !== NOBODY) return no('Nobody here is expecting them.'); if (!whole(c.to) || !principal(c.to) || c.to > P.n) return no('Nobody here goes by that number.'); if (!whole(c.on) || c.on <= s.now) return no('That is already past.'); return yes(0, plan(s, PLAN.newborn, c.who, c.to, c.on, s.since[0] ?? 0, 0, whole(c.stay ?? 0) ? c.stay ?? 0 : 0)); }
    case 'goes': { const bad = live(c.who); if (bad) return no(bad); if (!whole(c.on) || c.on <= s.now) return no('That is already past.'); if (!c.note?.trim()) return no('Nothing was said.'); const e = s.tell(KIND.told, [c.who], { spot: homeSpot(s, P.house[c.who]), n: c.on, say: `means to go: ${c.note.trim().slice(0, 80)}` }); return yes(e, plan(s, PLAN.goes, c.who, 0, c.on, e, 0, 0, c.note.trim().slice(0, 80))); }
    case 'asks': { if (!whole(c.who) || !principal(c.who) && !known(c.who) || c.who > P.n) return no('Nobody here goes by that number.'); if (!(c.skill in SKILL)) return no('Nobody at the works knows what that is.'); if (!whole(c.on) || c.on <= s.now) return no('That is already past.'); return yes(0, plan(s, PLAN.asks, c.who, 0, c.on, s.since[0] ?? 0, SKILL[c.skill])); }
    case 'shows': { const bad = live(c.who, c.to); if (bad) return no(bad); if (!(c.skill in SKILL)) return no('Nobody knows what that is.'); const there = ['no', 'late', 'on time'].indexOf(c.there); if (there < 0 || !c.note?.trim()) return no('Nothing was shown.'); return yes(shows(s, c.who, c.to, SKILL[c.skill], there, c.note.trim().slice(0, 120))); }
    case 'cold': { const bad = live(c.who); if (bad) return no(bad); if (!whole(c.minutes) || c.minutes < 1 || c.minutes > 1440) return no('That is not long enough to notice.'); const e = s.tell(KIND.met, [c.who], { spot: homeSpot(s, P.house[c.who]), n: c.minutes, say: c.note.trim().slice(0, 120) }); chilled(s, c.who, e, c.minutes); return yes(e); }
    case 'remember': { const bad = live(c.who) || about(c.with); if (bad) return no(bad); if (!(c.tone >= -100 && c.tone <= 100)) return no('Nothing is that good, or that bad.'); const e = s.tell(KIND.met, [c.who, c.with], { spot: homeSpot(s, P.house[c.who]), say: c.note.trim().slice(0, 120) }); remember(s, c.who, e, Math.round(c.tone), c.with); return yes(e); }
    default: return no('That is not something that can be done to a town.');
  }
}
const lastEvent = (s: State, p: number): number => s.cast.get(s.people.tale[p], 1);
