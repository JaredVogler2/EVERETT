// The long run. A hundred towns for thirty years each, watched by something that
// does not trust them, and a random life lived through the real scenes in every
// one of them.
//
//   node tools/hostile.ts --seeds 1-100 --years 30 --jobs 2      the towns and the lives
//   node tools/hostile.ts --agents --seeds 1-16                  people who care about one number, against matched towns
//   node tools/hostile.ts --search 1-6000                        the search against the oracle, in stories nobody wrote
//   node tools/hostile.ts --report                               what is in the journal
//
//   --journal FILE   one line of JSON for everything that finishes (EVERETT_SCRATCH or the temporary folder if not said)
//   --only towns     or lives
//
// It can be stopped at any time and started again: whatever is in the journal,
// for the same source, is not done twice. A half-written last line is dropped.
import { fork, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir, totalmem } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Told } from '../test/hostile/agents.ts';
import type { Broken, Law, Watched, Year } from '../test/hostile/laws.ts';
import type { Life } from '../test/hostile/lives.ts';
import type { Town } from '../src/core/town/index.ts';

interface Line { kind: 'town' | 'life'; seed: number; years: number; source: string; /** By the clock, and of one core. */ ms: number; cpu: number; mb: number; broken: Broken[]; digest: string; error?: string; class?: string; story?: string; min?: number; max?: number; residents?: number; wakes?: number; events?: number; counts?: Record<string, number>; yearly?: Year[]; life?: Life }
type Job = { kind: 'town' | 'life'; seed: number; years: number; source: string };
const HERE = fileURLToPath(import.meta.url), ROOT = join(dirname(HERE), '..'), args = process.argv.slice(2), flag = (k: string): boolean => args.includes('--' + k), value = (k: string, or: string): string => { const i = args.indexOf('--' + k); return i < 0 ? or : args[i + 1] ?? or; };
const range = (s: string): number[] => s.split(',').flatMap(x => { const [a, b] = x.split('-').map(Number); if (!Number.isInteger(a) || b !== undefined && !Number.isInteger(b)) throw new Error(`Not a list of seeds: ${s}`); return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i); });
/** The source that a line depends on. A town does not care what the scenes say. */
function source(...folders: string[]): string { const h = createHash('sha256'), walk = (d: string): void => { for (const f of readdirSync(join(ROOT, d), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const p = d + '/' + f.name; if (f.isDirectory()) walk(p); else { h.update(p); h.update(readFileSync(join(ROOT, p))); } } }; for (const f of folders) walk(f); return h.digest('hex').slice(0, 12); }
const TOWN = (): string => source('src/core/town', 'src/core/works'), LIFE = (): string => source('src/core', 'src/content');

// ---- one of the processes that does the work
async function work(): Promise<void> {
  const { watch } = await import('../test/hostile/laws.ts'), { outcome } = await import('../test/hostile/outcome.ts'), { lived } = await import('../test/hostile/lives.ts');
  process.on('message', (j: Job) => {
    const t0 = performance.now(), c0 = process.cpuUsage(), base = { kind: j.kind, seed: j.seed, years: j.years, source: j.source }; let line: Line;
    try {
      if (j.kind === 'town') {
        // Keep the daily, single-call and interrupted replays. Report the
        // watched town itself, even when a replay did not agree with it.
        let t!: Town;
        const w: Watched = watch(j.seed, j.years, {
          beliefs: true, again: true, finished: town => { t = town; },
          days: y => y % 10 === 0 ? [(j.seed * 37 + y * 11) % 365] : y % 10 === 7 ? [(j.seed * 53 + y * 17) % 365] : [],
        });
        const o = outcome(t, w.residents); line = { ...base, ms: 0, cpu: 0, mb: 0, broken: w.broken, digest: w.digest, class: o.class, story: o.story, min: w.min, max: w.max, residents: w.residents, wakes: w.wakes, events: w.events, counts: w.counts, yearly: w.yearly };
      } else { const l = lived(j.seed, j.years); line = { ...base, ms: 0, cpu: 0, mb: 0, broken: l.broken, digest: l.digest, life: l.life }; }
    } catch (x) { line = { ...base, ms: 0, cpu: 0, mb: 0, broken: [], digest: '', error: String((x as Error).stack ?? x).slice(0, 900) }; }
    const c = process.cpuUsage(c0); line.ms = Math.round(performance.now() - t0); line.cpu = Math.round((c.user + c.system) / 1000); line.mb = Math.round(process.memoryUsage().rss / 1e6); process.send!(line);
  });
  process.send!('ready');
}

// ---- the one that hands it out
const journal = value('journal', join(process.env.EVERETT_SCRATCH ?? tmpdir(), 'everett-hostile.jsonl'));
function read(): Line[] {
  if (!existsSync(journal)) return []; const text = readFileSync(journal, 'utf8'), out: Line[] = [], good: string[] = [];
  for (const l of text.split('\n')) { if (!l) continue; try { out.push(JSON.parse(l) as Line); good.push(l); } catch { console.log('  dropped a line that was only half written'); } }
  if (good.length && text !== good.join('\n') + '\n') writeFileSync(journal, good.join('\n') + '\n'); return out;
}
async function run(): Promise<void> {
  const seeds = range(value('seeds', '1-100')), years = Number(value('years', '30')), jobs = Math.max(1, Number(value('jobs', '2'))), only = value('only', ''), town = TOWN(), life = LIFE(), t0 = performance.now(); mkdirSync(dirname(journal), { recursive: true });
  const done = new Set(read().filter(l => !l.error).map(l => `${l.kind}/${l.seed}/${l.years}/${l.source}`)), todo: Job[] = [];
  for (const seed of seeds) for (const kind of ['town', 'life'] as const) { if (only && !only.startsWith(kind === 'town' ? 'town' : 'li')) continue; const j = { kind, seed, years, source: kind === 'town' ? town : life }; if (!done.has(`${kind}/${seed}/${years}/${j.source}`)) todo.push(j); }
  console.log(`${todo.length} to do, ${seeds.length} seeds, ${years} years, ${jobs} at once\njournal ${journal}\ntown source ${town}, story source ${life}`); let n = 0; const all = todo.length, kids: ChildProcess[] = [];
  process.on('SIGINT', () => { for (const k of kids) k.kill(); console.log('\nstopped; run it again to go on'); process.exit(130); });
  await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, () => new Promise<void>((ok, bad) => {
    const kid = fork(HERE, ['--work'], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); kids.push(kid); let now: Job | undefined;
    const next = (): void => { now = todo.shift(); if (now) kid.send(now); else { kid.disconnect(); ok(); } };
    kid.on('message', (m: Line | 'ready') => { if (m !== 'ready') { appendFileSync(journal, JSON.stringify(m) + '\n'); n++; const wrong = m.error ? 'FAILED ' + m.error.split('\n')[0] : m.broken.length ? m.broken.map(b => `${b.law} ${b.n}`).join(', ') : 'clean'; console.log(`${String(n).padStart(4)}/${all} ${m.kind} ${m.seed} ${(m.ms / 1000).toFixed(1)}s ${m.mb}MB ${wrong}${m.class ? ' | ' + m.class : ''}`); } next(); });
    kid.on('exit', code => { if (now && code) bad(new Error(`a worker stopped (${code}) in the middle of ${now.kind} ${now.seed}`)); });
  })));
  console.log(`done in ${((performance.now() - t0) / 1000).toFixed(0)} s`); report();
}

function report(): void {
  const { model } = cpus()[0], seen = new Map<string, Line>(); for (const l of read()) seen.set(`${l.kind}/${l.seed}/${l.years}`, l); const all = [...seen.values()], towns = all.filter(l => l.kind === 'town'), lives = all.filter(l => l.kind === 'life');
  const list = (l: number[]): string => { const s = [...new Set(l)].sort((a, b) => a - b), out: string[] = []; for (let i = 0; i < s.length; i++) { let k = i; while (s[k + 1] === s[k] + 1) k++; out.push(k > i ? `${s[i]}-${s[k]}` : String(s[i])); i = k; } return out.join(', ') || 'none'; }, sum = (f: (l: Line) => number, of = all): number => of.reduce((n, l) => n + f(l), 0);
  console.log(`\n${cpus().length} x ${model.trim()}, ${(totalmem() / 2 ** 30).toFixed(0)} GB, Node ${process.version}, ${process.platform}`);
  for (const [what, l] of [['towns', towns], ['lives', lives]] as const) {
    if (!l.length) continue; const ok = l.filter(x => !x.error), sources = [...new Set(l.map(x => x.source))], laws = new Map<Law, { seeds: number; n: number; first: string }>(); for (const x of ok) for (const b of x.broken) { const a = laws.get(b.law) ?? { seeds: 0, n: 0, first: `seed ${x.seed}: ${b.first[0]}` }; a.seeds++; a.n += b.n; laws.set(b.law, a); }
    console.log(`\n${what.toUpperCase()}  ${ok.length} finished, seeds ${list(ok.map(x => x.seed))}, ${[...new Set(l.map(x => x.years))].join(' and ')} years, source ${sources.join(' and ')}`); if (l.length > ok.length) console.log(`  ${l.length - ok.length} fell over: ${l.filter(x => x.error).map(x => `${x.seed} (${x.error!.split('\n')[0]})`).join('; ')}`);
    console.log(`  ${ok.filter(x => !x.broken.length).length} of ${ok.length} with every law kept, ${(sum(x => x.cpu, l) / 1000).toFixed(0)} s of one core (${(sum(x => x.ms, l) / 1000).toFixed(0)} s by the clock), ${Math.max(...l.map(x => x.mb))} MB at most`); for (const [k, a] of [...laws].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${k.padEnd(8)} broken ${a.n} times in ${a.seeds} of ${ok.length}. ${a.first}`);
    if (what === 'towns' && ok.length) {
      const starts = ok.map(x => x.residents!), ends = ok.map(x => x.yearly!.at(-1)!.living), able = ok.map(x => Math.min(...x.yearly!.map(y => y.lives))), kinds = new Map<string, number>(); for (const x of ok) kinds.set(x.class!, (kinds.get(x.class!) ?? 0) + 1);
      console.log(`  started with ${Math.min(...starts)} to ${Math.max(...starts)}, never under ${Math.min(...ok.map(x => x.min!))} or over ${Math.max(...ok.map(x => x.max!))}, ended with ${Math.min(...ends)} to ${Math.max(...ends)}`); console.log(`  at the worst moment ${Math.min(...able)} people could have been the next life`); console.log(`  ${(sum(x => x.wakes!, ok) / 1e6).toFixed(1)} million wake-ups, ${(sum(x => x.events!, ok) / 1e6).toFixed(2)} million events`);
      console.log(`  ${kinds.size} ways it ended, ${new Set(ok.map(x => x.story)).size} long stories, ${new Set(ok.map(x => x.digest)).size} different towns`); for (const [k, n] of [...kinds].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) console.log(`    ${String(n).padStart(3)}  ${k}`);
      const c: Record<string, number> = {}; for (const x of ok) for (const [k, n] of Object.entries(x.counts!)) c[k] = (c[k] ?? 0) + n; console.log('  counted: ' + Object.entries(c).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, n]) => `${k} ${n}`).join(', '));
    } else if (ok.length) { const l = ok.map(x => x.life!); console.log(`  ${l.reduce((n, x) => n + x.scenes, 0)} scenes, ${l.reduce((n, x) => n + x.answers, 0)} answers, ${Math.min(...l.map(x => x.years)).toFixed(1)} to ${Math.max(...l.map(x => x.years)).toFixed(1)} years, ${new Set(ok.map(x => x.digest)).size} different, the longest wait for one answer ${Math.max(...l.map(x => x.wait))} ms`);
      const been = new Map<string, number>(), who = new Map<string, number>(); for (const x of l) { for (const s of new Set(x.route)) been.set(s, (been.get(s) ?? 0) + 1); for (const p of new Set(x.route.map(s => s.replace(/\d+$/, '')))) who.set(p, (who.get(p) ?? 0) + 1); }
      console.log(`  ${new Set(l.map(x => x.route.join())).size} different routes through ${been.size} scenes: ${[...been].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => `${k} ${n}`).join(', ')}`); }
  }
}

async function agents(): Promise<void> {
  const { HANDS, life } = await import('../test/hostile/agents.ts'), seeds = range(value('seeds', '1-16')), marks = value('years', '10,30').split(',').map(Number), only = value('only', ''), t0 = performance.now(), base = seeds.map(s => life(s, HANDS['left alone'], marks)), keys: (keyof Told)[] = ['planes', 'billed', 'wages', 'shut', 'closures', 'missed', 'home', 'stood', 'away', 'crossers', 'working', 'evicted', 'short', 'solitary', 'left', 'learnt', 'refused', 'letgo', 'living'];
  const mean = (l: Told[][], i: number, k: keyof Told): number => l.reduce((n, x) => n + x[i][k], 0) / l.length, show = (k: keyof Told, v: number): string => k === 'billed' || k === 'wages' ? (v / 1e8).toFixed(1) + 'm' : v.toFixed(v < 10 ? 1 : 0);
  console.log(`${seeds.length} matched towns, seeds ${value('seeds', '1-16')}. Averages, then how much more or less than the same towns left alone, and in how many of them it went that way.\n`);
  for (const [i, y] of marks.entries()) { console.log(`AFTER ${y} YEARS\n  ${'left alone'.padEnd(28)} ${keys.map(k => `${k} ${show(k, mean(base, i, k))}`).join(', ')}`); }
  for (const [name, hand] of Object.entries(HANDS)) { if (name === 'left alone' || only && !only.split(',').some(o => name.includes(o))) continue; const l = seeds.map(s => life(s, hand, marks)); for (const [i, y] of marks.entries()) console.log(`  ${name.padEnd(28)} ${String(y).padStart(2)}y  ${keys.map(k => { const a = mean(l, i, k), b = mean(base, i, k), up = l.filter((x, s) => x[i][k] > base[s][i][k]).length, down = l.filter((x, s) => x[i][k] < base[s][i][k]).length; return a === b ? '' : `${k} ${a > b ? '+' : '-'}${b ? Math.abs(100 * (a - b) / b).toFixed(0) + '%' : show(k, Math.abs(a - b))} (${Math.max(up, down)}/${seeds.length})`; }).filter(Boolean).join(', ')}`); }
  console.log(`\n${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
async function search(): Promise<void> {
  const { trial } = await import('../test/hostile/fuzz.ts'), { engine } = await import('../test/hostile/kit.ts'), e = await engine(), l = range(value('search', '1-6000')), t0 = performance.now(), wrong: string[] = []; let stories = 0, histories = 0, searches = 0;
  for (let i = 0; i < l.length; i += 100) { const t = trial(e, l[i], l[Math.min(l.length, i + 100) - 1]); stories += t.stories; histories += t.histories; searches += t.searches; wrong.push(...t.wrong); if (process.stdout.isTTY) process.stdout.write(`\r${stories} stories, ${wrong.length} wrong`); }
  console.log(`\n${stories} stories, ${histories} histories, ${searches} searches, ${wrong.length} different, ${((performance.now() - t0) / 1000).toFixed(0)} s`); for (const w of wrong.slice(0, 5)) console.log(w); if (wrong.length) process.exitCode = 1;
}
if (flag('work')) await work(); else if (flag('agents')) await agents(); else if (flag('search')) await search(); else if (flag('report')) report(); else await run();
