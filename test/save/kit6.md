# Kit on the pier in the original build

At 6.14 pm in seed 7, Nell has held the boat. Kit has reached Jo and still
has the fare. Rules 6, evening-7, build `faf6b418abb5a03a`, nine answers.
The test drawer supplies the slot, date and label. The original engine and
Keeper supply the choices, saved game, checksums and import check.
Game `d6ca52ec8387c245`, town `fafdbbd614058599`, 956 bytes.

To reproduce from the repository root with Node 24 and dependencies installed,
use an empty directory inside .cache.

```sh
mkdir -p .cache/original-crossing
git archive b1b7978 -- src package.json test/wander.ts test/save | tar -x -C .cache/original-crossing
cd .cache/original-crossing
cat > export.ts <<'SCRIPT'
import { Game, quickly } from './src/core/game.ts';
import { clockText, dateText } from './src/core/clock.ts';
import { rig } from './test/wander.ts';
import { doc, Drawer } from './test/save/kit.ts';
import { createKeeper, FORMAT } from './src/save/index.ts';
import { writeFileSync } from 'node:fs';
const g = Game.create(rig(), 7, 'nell');
for(let i=0;i<40 && g.view.key!=='kit/token';i++){
 const key=g.view.key, a=key==='nell/bell'?'wait':g.suggest();
 console.log(key,a);
 g.act(a);
}
if(g.view.key!=='kit/token') throw Error(g.view.key);
const game = g.save(), shelves = g.shelves(), keeper = createKeeper({path:'/',store:new Drawer()});
const stamp = {format:FORMAT,rules:game.rules,content:game.content,build:'faf6b418abb5a03a'};
const when = dateText(g.world.t)+' '+clockText(g.world.t);
const reminder = {who:'Kit',when,did:'Ran down the pier',where:'Bellwether'};
const file = await keeper.exportFile(doc(g.log.length, { stamp, reminder, game, shelves }));
const result = await keeper.importFile(file);
if(!result.ok) throw Error(result.why);
const reopened = quickly(Game.open(rig(),result.doc.game,result.doc.shelves));
if(reopened.digest()!==g.digest()) throw Error('mismatch');
console.log(stamp,g.view.key,g.digest(),g.world.town.digest(),when,g.log.length,shelves.a?.sum,file.size);
writeFileSync('kit6.everett',new Uint8Array(await file.arrayBuffer()));
SCRIPT
node export.ts
cmp kit6.everett ../../test/save/kit6.everett
```
