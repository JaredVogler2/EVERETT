import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, dayOf, nextMonth } from '../../src/core/clock.ts';
import { Crew } from '../../src/core/works/crew.ts';
import type { Job } from '../../src/core/works/floor.ts';
import { Works } from '../../src/core/works/index.ts';
import { seen } from './kit.ts';

type Pack = { jobs: Job[]; dues: { day: number; pays: number }[] };
/** Things only the world knows, and the first day each of them could show. */
const SECRETS: { name: string; tell: (p: Pack, k: number) => void; shows: (p: Pack, day: number) => number }[] = [
  { name: 'whether the part will really come', tell: (p, k) => p.jobs.forEach(j => { if (j.partsDue) j.hush = { ...j.hush, slip: [0, 9, 23][k] }; }), shows: p => Math.min(...p.jobs.filter(j => j.partsDue).map(j => dayOf(j.partsDue))) },
  { name: 'how long they will stand being let down', tell: (p, k) => p.jobs.forEach(j => { j.hush = { ...j.hush, patience: [15, 40, 75][k] }; }), shows: p => Math.min(...p.jobs.map(j => dayOf(j.due) + 15)) },
  { name: 'who will not pay', tell: (p, k) => { p.jobs.forEach(j => { j.hush = { ...j.hush, pays: [0, 30, -1][k] }; }); p.dues.forEach(x => { x.pays = [0, 30, -1][k]; }); }, shows: (p, day) => Math.min(day + 14, ...p.dues.map(x => x.day)) },
];

test('nobody acts on what they could not know: change the secret and nothing moves until the day it shows', () => {
  const told = SECRETS.map(() => 0), quietly = SECRETS.map(() => 0);
  for (let seed = 1; seed <= 7; seed++) {
    const w = Works.create(seed), c = Crew.first(seed, w); let t = START, pay = nextMonth(START);
    for (let k = 0; k < 130 && w.open; k++) {
      if (k % 13 === 2 || k === 0) for (const [i, secret] of SECRETS.entries()) {
        const worlds = [0, 1, 2].map(n => { const p = structuredClone(w.pack()) as unknown as Pack; secret.tell(p, n); return { p, w: Works.unpack(p), c: c.clone() }; });
        const shows = secret.shows(worlds[0].p, dayOf(t)); if (!Number.isFinite(shows)) continue;
        let u = t, due = pay, before = true;
        for (let week = 0; week < 26; week++) {
          const monday = (dayOf(u) + 7 - (dayOf(u) + 5) % 7) * DAY, next = Math.min(monday, due);
          const stop = before && dayOf(next) > shows ? shows * DAY : next;       // the morning of the day, before the post
          const out = worlds.map(x => { const m = x.c.minutes(u, stop); const news = x.w.week(stop, x.c.roster, m); const p = stop === due ? x.w.payday(due, x.c.roster) : null; if (p && x.w.open) x.c.month(due, x.w.openings(due, x.c.roster)); return JSON.stringify([news, p, x.w.openings(stop, x.c.roster), x.c.roster.length]) + seen(x.w, stop); });
          const same = out[0] === out[1] && out[1] === out[2];
          if (before) { assert.ok(same, `seed ${seed}, week ${k + week}: ${secret.name}`); quietly[i]++; }
          else if (!same) { told[i]++; break; }
          if (stop === due) due = nextMonth(due);
          if (stop >= shows * DAY) before = false;
          u = stop;
        }
      }
      const monday = (dayOf(t) + 7 - (dayOf(t) + 5) % 7) * DAY, next = Math.min(monday, pay);
      w.week(next, c.roster, c.minutes(t, next)); if (next === pay) { w.payday(pay, c.roster); c.month(pay, w.openings(pay, c.roster)); pay = nextMonth(pay); } t = next;
    }
  }
  console.log('  ' + SECRETS.map((s, i) => `${s.name}: ${quietly[i]} looks the same, ${told[i]} told apart once it showed`).join('. ') + '.');
  told.forEach((n, i) => assert.ok(n > 25, `${SECRETS[i].name} does matter in the end`));
});
