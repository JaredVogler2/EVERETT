# Gus’s first shift in the original build

This is an actual export from the game and Keeper at b1b7978. The slot,
timestamp and reminder come from the test harness. The town, branches,
choice log, checkpoint and file format come from that revision. No private
data or network access are involved. The original site build identified
itself as faf6b418abb5a03a. The export is 264,667 bytes.

To repeat, from the repository root with Node 24 and dependencies installed,
extract only those old sources into an empty directory under .cache.

```sh
mkdir -p .cache/rules6-export
git archive b1b7978 -- src package.json test/wander.ts test/save | tar -xf - -C .cache/rules6-export
cd .cache/rules6-export
cat > export.ts <<'SCRIPT'
import { Game, quickly } from './src/core/game.ts';
import { clockText, dateText } from './src/core/clock.ts';
import { rig } from './test/wander.ts';
import { doc, Drawer } from './test/save/kit.ts';
import { createKeeper, FORMAT } from './src/save/index.ts';
import { writeFileSync } from 'node:fs';
const g = Game.create(rig(), 7, 'gus1');
while (g.view.scene === 'gus1' && g.log.length < 60) g.act(g.suggest());
const game = g.save(), shelves = g.shelves(), keeper = createKeeper({ path: '/', store:new Drawer() });
const stamp = {format: FORMAT, rules: game.rules, content: game.content, build:'faf6b418abb5a03a'};
const when = dateText(g.world.t)+' '+clockText(g.world.t);
const reminder = {who:'Gus',when, did:'Finished the first shift', where:'Landing'};
console.log(stamp, g.view.key, g.digest(), g.world.town.digest(), when, g.log.length, g.log[0], Object.entries(shelves).map(([id,s])=>[id,s.at,s.sum,s.scene]));
const file = await keeper.exportFile(doc(g.log.length, { stamp, reminder, game, shelves }));
console.log(file.size, 'bytes');
const result=await keeper.importFile(file);
if(!result.ok) throw Error(result.why);
const reopened=quickly(Game.open(rig(),result.doc.game,result.doc.shelves));
if(reopened.digest()!==g.digest()) throw Error('mismatch');
writeFileSync('gus.everett',new Uint8Array(await file.arrayBuffer()));
SCRIPT
node export.ts
```

The original first question after the shift is gus2/round. The checkpoint
is at minute 414365 immediately *before* the next scene runs. Its original
checksum is 17f080296d831de8. The rest of that year is calculated when
entering the next scene. With the old rules the town reached
ab76c6df32910d8c and the world reached 61f91d714f7734b0 there. After the
upgrade, events generated after the checkpoint can change. The game warns
about this before accepting the file. See the rules 6 test in
[test/pause-vault.test.ts](../pause-vault.test.ts) for the current branch,
re-export and second profile checks.

## The second file

`gus8.everett` is a second real export from revision `1632dac`, with the
same scene and sixteen answers in town 22. To reproduce it, use that revision
in the archive command, change the seed from 7 to 22 and use the test label
`rules-8-1632dac` in place of the site build number. The file is 266,872
bytes. Its original checkpoint checksum is `d2d8d75f69e4ffe3`. The old town
reached `ac20aa2c6cb91df0` and the old world reached `506b3b8d8aab9a25`.

In both cases the expected checkpoint in the test comes from unpacking
the saved world in the **old** code at `1632dac` and calling
`world.digest('9')`. Only the rules label changes in this calculation.
The old town already counted its passengers that morning. On resuming,
the next count takes account of pupils absent from school. The checkpoint
and any journeys already queued keep their original order.
