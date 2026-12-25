// Play the game as text, with no screen and no privileged information.
//   node tools/tell.ts                         play by typing numbers or ids
//   node tools/tell.ts --do cord,sail,wait     take these answers in order, then let people decide for themselves
//   node tools/tell.ts --do … --until ruth     stop when a scene begins
//   node tools/tell.ts --quiet --digest        print only the canonical state summary
import { createInterface } from 'node:readline';
import { Game } from '../src/core/game.ts';
import { rig, settleTown } from '../src/content/rig.ts';
import { Town } from '../src/core/town/index.ts';
import { principal } from '../src/core/cast.ts';
import { print } from '../src/play/print.ts';

settleTown(seed => Town.create(seed), p => Town.unpack(p));
const arg = (k: string): string | undefined => { const i = process.argv.indexOf('--' + k); return i < 0 ? undefined : process.argv[i + 1] ?? ''; };
const has = (k: string) => process.argv.includes('--' + k);
const g = Game.create(rig(), Number(arg('seed') ?? 1), arg('from') ?? 'nell');
const name = (p: number) => principal(p)?.first ?? (p ? g.world.town.person(p)?.first : undefined) ?? '—';
const plan = arg('do')?.split(',').filter(Boolean), until = arg('until') ?? 'under', color = !has('plain'), quiet = has('quiet');
const show = () => { if (!quiet) console.log(print(g.view, name, color) + '\n'); };
show();
if (plan) {
  // Scripted. Anything not in the plan is left to the person's own judgement, like a history with no player.
  for (let n = 0; n < 400 && g.view.scene !== until; n++) {
    const next = plan[0], act = next && g.view.acts.find(a => a.id === next && !a.off && !a.meta);
    if (act) plan.shift();
    const a = act ? act.id : g.suggest();
    if (!quiet) console.log(color ? `\x1b[33m> ${a}\x1b[0m` : '> ' + a);
    g.act(a); show();
  }
  if (plan.length) { console.error('Never got to use: ' + plan.join(', ')); process.exitCode = 1; }
  if (has('digest')) console.log(g.digest());
} else {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  rl.setPrompt('> '); rl.prompt();
  rl.on('line', line => {
    const s = line.trim(), v = g.view, act = v.acts[Number(s) - 1] ?? v.acts.find(a => a.id === s);
    if (s === 'q') { rl.close(); return; }
    try { if (act) { g.act(act.id); show(); } else console.log('Type a number, or q.'); } catch (e) { console.log((e as Error).message); }
    rl.prompt();
  });
}
