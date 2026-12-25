// One history of the works, as a drawer full of receipts.
//   node tools/works.ts                     seed 1, two years, a receipt a month
//   node tools/works.ts 102 30              thirty years, a receipt a year
//   node tools/works.ts 102 30 --first 1 --push promised --ride voucher --bays 2 --training 0 --upkeep 2 --night --owner linus
//   node tools/works.ts 102 30 --months     every month anyway
//   node tools/works.ts 102 1 --everything  every order, part and ride home
// The people are a stand-in crew (src/core/works/crew.ts), not the town.
import { DAY, MONTHS, START, clockText, dateOf, dateText, monthOf, yearOf } from '../src/core/clock.ts';
import { Crew, trial } from '../src/core/works/crew.ts';
import { Works } from '../src/core/works/index.ts';
import { TRADES } from '../src/core/works/types.ts';
import type { MoneyIn, MoneyOut, Owner, WorksMonth, WorksNews, WorksOrder, WorksPolicy } from '../src/core/works/types.ts';

const args = process.argv.slice(2), take = (k: string): string | undefined => { const i = args.indexOf('--' + k); if (i < 0) return undefined; const v = args[i + 1]; return v === undefined || v.startsWith('--') ? 'yes' : v; };
const plain = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1]?.startsWith('--') && !['--night', '--months', '--everything'].includes(args[i - 1]))).map(Number);
const seed = plain[0] ?? 1, years = plain[1] ?? 2, everything = take('everything') !== undefined, monthly = everything || take('months') !== undefined || years <= 2;
if (![seed, years].every(Number.isInteger) || years < 1 || years > 60) { console.error('A seed and a number of years, please: node tools/works.ts 102 30'); process.exit(1); }
const start: Partial<WorksPolicy> = {
  ...(take('first') ? { first: Number(take('first')) } : {}), ...(take('push') ? { push: take('push') as WorksPolicy['push'] } : {}), ...(take('ride') ? { ride: take('ride') as WorksPolicy['ride'] } : {}), ...(take('bays') ? { bays: Number(take('bays')) } : {}),
  ...(take('training') ? { training: Number(take('training')) } : {}), ...(take('upkeep') ? { upkeep: Number(take('upkeep')) } : {}), ...(take('night') ? { night: true } : {}), ...(take('owner') ? { owner: take('owner') as Owner } : {}),
};
{ const w = Works.create(seed), said = Object.keys(start).length ? w.set(START, start, 0) : { ok: true as const }; if (!said.ok) { console.error(`On the first evening they were told: ${said.why}`); process.exit(1); } }

// ---- words ----

const WIDE = 74, money = (cents: number): string => (cents < 0 ? '-$' : '$') + String(Math.floor(Math.abs(cents) / 100)).replace(/\B(?=(\d{3})+$)/g, ',') + '.' + String(Math.abs(cents) % 100).padStart(2, '0');
const row = (label: string, right: string, sign = ' '): string => `  ${sign} ${label}${' '.repeat(Math.max(1, WIDE - 4 - label.length - right.length))}${right}`, rule = (c = '-'): string => c.repeat(WIDE);
/** Fills lines to the width of a receipt. `lead` goes in front of the first and the rest hang under it. */
const wrap = (text: string, lead: string): string => { const lines = ['']; for (const w of text.split(' ')) { const line = lines.at(-1)!; if (!line) lines[lines.length - 1] = w; else if (lead.length + line.length + w.length < WIDE) lines[lines.length - 1] = `${line} ${w}`; else lines.push(w); } return lines.map((l, i) => (i ? ' '.repeat(lead.length) : lead) + l).join('\n'); };
const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const IN: Record<MoneyIn, string> = { deposits: 'deposits', balances: 'bills paid by customers', drawn: 'borrowed from the bank', lent: 'lent by a neighbor', capital: 'put in by the owner', sales: 'things sold' };
const OUT: Record<MoneyOut, string> = { wages: 'wages', parts: 'parts', rent: 'rent', running: 'lights, water, insurance', upkeep: 'looking after the jig', rides: 'rides home', hired: 'hands hired in from outside', interest: 'interest', refunds: 'deposits given back', repaid: 'paid back to the bank', returned: 'loans and held pay given back', owners: 'to the owners' };
const CREW = { airframe: 'the airframe crew', engine: 'the engine crew', electrical: 'the electricians', inspect: 'the inspector', machine: 'the machinists', paint: 'the painters', stores: 'stores' };
const OWNERS: Record<Owner, string> = { partners: 'Gus and Linus', linus: 'Linus on his own', cooperative: 'everybody who works there', astley: 'Astley', outside: 'an outside buyer', nobody: 'nobody' };
const SHUT: Record<string, string> = { wages: 'It could not pay the wages.', bills: 'It could not pay its bills.', careful: 'Linus stopped while everybody could still be paid.', 'worth more empty': 'The land was worth more without it.', 'head office': 'Head office had a list, and this was on it.' };
const because = (why = ''): string => { const [k, trade] = why.split(' '), who = CREW[trade as keyof typeof CREW]; return ({ part: 'the part came late', place: 'there was nowhere to put it', jig: 'it waited its turn for the jig', broken: 'the jig was down', stop: 'suppliers wanted cash first', rework: 'the inspector sent it back', hands: `there was nobody in ${trade}`, busy: `${who} had another job on` } as Record<string, string>)[k] ?? (why === 'started late' ? 'it was started late' : why); };

const PUSH: Record<string, string> = { oldest: 'the oldest job first', easy: 'the easiest job first', promised: 'whatever was promised first' }, COVER: Record<string, string> = { none: 'no more rides home', promise: 'rides home on somebody’s word', voucher: 'rides home paid for before the work starts' }, REASON: Record<string, string> = { money: 'to save money', better: 'now there is some money', waiting: 'there are planes waiting', jig: 'everything is waiting for the jig', slack: 'the jig is hardly busy' };
/** "bays 2, night false" the way somebody would write it on a card. */
const card = (note = ''): string => note.split(', ').map(x => { const [k, v] = x.split(' ');
  return k === 'bays' ? `${['no bays', 'one bay', 'two bays', 'three bays', 'four bays'][Number(v)]}` : k === 'night' ? (v === 'true' ? 'a night shift' : 'no night shift') : k === 'training' ? (v === '0' ? 'no places for learners' : `${v} ${v === '1' ? 'place' : 'places'} for learners`) : k === 'upkeep' ? ['nothing spent on the jig', 'the jig looked after', 'the jig put right'][Number(v)]
    : k === 'push' ? PUSH[v] : k === 'ride' ? COVER[v] : k === 'first' ? (v === 'undefined' ? 'nothing out of turn' : `no. ${v} before everything`) : `${k} ${v}`; }).join(', ');
const known = new Map<number, WorksOrder>(), big = (id = 0): boolean => { const k = known.get(id)?.kind; return !!k && k !== 'boat'; };
const name = (n: WorksNews): string => { const o = known.get(n.order!); return o ? `no. ${o.id}, ${o.craft} for ${o.customer}` : `no. ${n.order}, ${n.note}`; };
/** A thing that happened, in a sentence. The second word is whether it is worth a line in a thirty-year history. */
function said(n: WorksNews): [text: string, matters: boolean] | null {
  const c = money(n.cents ?? 0);
  switch (n.kind) {
    case 'order': return [`Taken in: ${name(n)}, at ${c}.`, false];
    case 'finished': return [`Out: ${name(n)}. ${n.why ? `Late, because ${because(n.why)}.` : 'On time.'} ${c} still to come.`, n.order === 1];
    case 'late': return [`Late: ${name(n)}, because ${because(n.why)}.`, false];
    case 'cancelled': return [`Taken away unfinished: ${name(n)}.${n.why === 'closing' || n.why === 'closed' ? '' : ` They had waited long enough: ${because(n.why)}.`}`, big(n.order) && n.why !== 'closing'];
    case 'part': return [upper(n.why ? `${n.note} for no. ${n.order} did not come.` : `${n.note} came for no. ${n.order}.`), false];
    case 'breakdown': return [`The jig is down. ${c} to put right${n.why === 'run down' ? ', and nobody can say they were not told' : ''}.`, false];
    case 'mended': return ['The jig is back.', false];
    case 'shortpay': return [`Payday was ${c} short.`, true];
    case 'held': return [`${c} of everybody’s pay was kept back${n.note === '1' ? '' : `, ${n.note} months running`}.`, n.note === '1'];
    case 'offer': return [`Somebody from outside would give ${c} for it.`, true];
    case 'voted': return [`They voted: ${n.cents} to sell it, ${n.note} to keep it.`, true];
    case 'paid': return n.note === 'owners' ? [`${c} to ${OWNERS[n.to ?? 'partners']}.`, false] : [`${c} to hand no. ${n.pid} (${n.note}).`, false];
    case 'loan': return [`Somebody lent it ${c}.`, true];
    case 'hiring': return [`Wanted: ${n.note}.`, false];
    case 'notice': return n.note === 'closing' ? [`Notice on the gate. ${SHUT[n.why ?? ''] ?? ''}`, true] : n.note === 'suppliers' ? ['Suppliers want cash before they send anything.', true] : [`The mail contract was ${n.why ? `lost, on ${n.why === 'late' ? 'lateness' : 'price'}` : 'kept'}.`, true];
    case 'closed': return [`Shut. ${SHUT[n.why ?? ''] ?? ''} ${n.cents ? `${c} left for ${OWNERS[n.to ?? 'partners']}.` : 'Nothing left for the owners.'}`, true];
    case 'reopened': return [`Open again, under ${OWNERS[n.note as Owner] ?? n.note}.`, true];
    case 'sold': return n.note === 'jig' ? [`The jig was sold for ${c}, for wages.`, true] : [`It belongs to ${OWNERS[n.note as Owner] ?? n.note} now.${n.cents ? ` ${c} changed hands.` : ''}`, true];
    case 'policy': return [`On the noticeboard: ${card(n.note)}${n.why ? `, ${REASON[n.why] ?? n.why}` : ''}.`, true];
    case 'claim': return [`${c} never paid: ${{ wages: `wages, hand no. ${n.pid}`, owner: `hand no. ${n.pid}, lent or held back`, supplier: 'suppliers', landlord: 'rent', bank: 'the bank', deposit: 'deposits', unpaid: `no. ${n.order}, by the customer` }[n.note ?? ''] ?? n.note}.`, n.note !== 'wages' && n.note !== 'owner' && n.note !== 'unpaid'];
    case 'ride': return [n.why ? `Hand no. ${n.pid} was promised a ride home and never saw the money.` : `Hand no. ${n.pid} stayed past the ferry for no. ${n.order}${n.note === 'voucher' ? ' with the ride paid for' : n.note === 'promise' ? ' on a promise of a ride' : ' and found their own way home'}.`, false];
  }
}

// ---- the history ----

const rows = new Map<number, WorksMonth & { hands: number; bays: number }>(), happened: WorksNews[] = [];
const look = (w: Works): void => { for (const o of w.orders()) known.set(o.id, o); };
const first = Works.create(seed); if (Object.keys(start).length) first.set(START, start, 0); look(first);
console.log(`${rule('=')}\nTHE WORKS, seed ${seed}. ${dateText(START)}, Year 0, ${clockText(START + 1080)}.\n${rule('=')}`);
console.log(wrap(`${money(first.cash)} in the bank and ${Crew.first(seed, first).roster.length} people on the books. About ${first.runway(START)} weeks of money if nobody else comes through the door. It belongs to ${OWNERS[first.policy.owner]}. Bays ${first.policy.bays}, ${first.policy.night ? 'a night shift' : 'no night shift'}, ${card(`training ${first.policy.training}`)}, ${first.policy.ride === 'none' ? 'no rides home' : COVER[first.policy.ride]}, ${PUSH[first.policy.push]}${first.policy.first ? `, and no. ${first.policy.first} before everything` : ''}.`, '  '));
for (const o of first.orders()) console.log(wrap(`No. ${o.id}, ${o.craft} for ${o.customer}, ${o.place === 'bay' ? `Bay ${['', 'One', 'Two', 'Three', 'Four'][o.bay!]}` : o.place === 'bench' ? 'on the bench' : 'waiting outside'}. ${Math.ceil(o.steps.reduce((n, s) => n + s.left, 0) / 60)} hours to do, due ${dateText(o.due)}${o.partsDue ? `. ${upper(o.part!)} is on its way` : ''}.`, '  - '));
const run = trial(seed, { years, start, hear: (news, _t, w, crew) => { look(w); for (const m of w.ledger(2)) rows.set(m.from, { ...m, hands: crew.roster.length, bays: w.policy.bays }); happened.push(...news); } });

type Receipt = { title: string; months: (WorksMonth & { hands: number; bays: number })[]; from: number; until: number };
const receipts: Receipt[] = [], last = happened.at(-1)?.t ?? START;
for (const m of [...rows.values()].sort((a, b) => a.from - b.from)) { const title = monthly ? `${MONTHS[monthOf(m.from)]}, Year ${yearOf(m.from)}` : `Year ${yearOf(m.from)}`, r = receipts.at(-1); if (r?.title === title) { r.months.push(m); r.until = m.until; } else receipts.push({ title, months: [m], from: m.from, until: m.until }); }
let wrong = 0;
for (const r of receipts) {
  const add = <K extends string>(side: 'in' | 'out', k: K): number => r.months.reduce((n, m) => n + (m[side] as Record<string, number>)[k], 0), opening = r.months[0].opening, closing = r.months.at(-1)!.closing, end = r === receipts.at(-1) ? last + 1 : r.until;
  const got = (Object.keys(IN) as MoneyIn[]).map(k => [IN[k], add('in', k)] as const), spent = (Object.keys(OUT) as MoneyOut[]).map(k => [OUT[k], add('out', k)] as const), n = (k: 'taken' | 'finished' | 'late' | 'result'): number => r.months.reduce((a, m) => a + m[k], 0);
  if (opening + got.reduce((a, [, c]) => a + c, 0) - spent.reduce((a, [, c]) => a + c, 0) !== closing || r.months.some((m, i) => i && m.opening !== r.months[i - 1].closing)) { wrong++; console.log('THIS ONE DOES NOT ADD UP'); }
  console.log(`\n${rule()}\n${r.title.toUpperCase()}${`${r.months.at(-1)!.bays || 'no'} bays, ${r.months.at(-1)!.hands} people`.padStart(WIDE - r.title.length)}\n${rule()}`);
  console.log(row('in the bank at the start', money(opening))); for (const [k, c] of got) if (c) console.log(row(k, money(c), '+')); for (const [k, c] of spent) if (c) console.log(row(k, money(c), '-'));
  console.log(row('in the bank at the end', money(closing), '=')); console.log(row('work invoiced, less what it all cost', money(n('result')))); console.log(row('came in, went out, late', `${n('taken')}, ${n('finished')}, ${n('late')}`));
  for (const x of happened) if (x.t >= r.from && x.t < end || r === receipts.at(-1) && x.t >= end) { const s = said(x); if (s && (everything || s[1])) console.log(wrap(s[0], `  ${`${MONTHS[monthOf(x.t)].slice(0, 3)} ${dateOf(x.t)}`.padEnd(8)}`)); }
}

// ---- the bottom of the drawer ----

const b = run.works.books(), shut = run.closed && (happened.findLast(n => n.kind === 'closed')?.t ?? run.closed), hours = (list: readonly number[]): string => Math.round(list.reduce((x, y) => x + y, 0) / 60).toLocaleString('en-US');
console.log(`\n${rule('=')}\n${run.closed ? `SHUT ${dateText(shut)}, Year ${yearOf(shut)}, after ${((shut - START) / (365 * DAY)).toFixed(1)} years` : `STILL OPEN after ${years} years, on ${run.bays} bays, with ${money(run.works.cash)} in the bank`}\n${rule('=')}`);
console.log(row('paid in wages, all told', money(b.moved.wages))); console.log(row('paid to whoever owned it', money(b.moved.owners)));
if (run.closed) for (const [k, to] of [['wages', 'wages'], ['suppliers', 'supplier'], ['rent', 'landlord'], ['the bank', 'bank'], ['deposits', 'deposit'], ['loans and held pay', 'owner']] as const) { const c = run.works.claims().filter(x => x.to === to).reduce((n, x) => n + x.cents, 0); console.log(row(`never paid: ${k}`, money(c))); }
console.log(row('hours given', hours(b.labour.given))); console.log(row('on a job, teaching, and waiting for one', `${hours(b.labour.used)}, ${hours(b.labour.taught)}, ${hours(b.labour.idle)}`));
console.log(row('hired, let go, left, and learned a trade', `${run.crew.hired}, ${run.crew.letGo}, ${run.crew.quit}, ${run.crew.trained}`));
console.log(wrap(`Hours spent waiting, by trade: ${TRADES.map((t, i) => `${t} ${hours([b.labour.idle[i]])}`).join(', ')}.`, '    '));
console.log(`\n${receipts.length} receipts${wrong ? `, ${wrong} of them wrong` : ', and every one adds up to the cent'}.`); if (wrong) process.exitCode = 1;
