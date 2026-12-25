// Another process altogether. Opens saves it is handed and says what it found.
// One file to a line of standard input, and one digest to a line of what comes back.
import { quickly, Game, type GameDoc, type PackedStop } from '../../src/core/game.ts';
import { createKeeper } from '../../src/save/index.ts';
import { Drawer } from '../save/kit.ts';
import { rig } from '../wander.ts';

let text = ''; for await (const part of process.stdin) text += String(part);
const keeper = createKeeper({ path: '/', store: new Drawer() });
for (const line of text.split('\n').filter(Boolean)) {
  const r = await keeper.importFile(new Blob([Buffer.from(line, 'base64')])); if (!r.ok) { console.log(r.why); continue; }
  const doc = r.doc.game as GameDoc, shelves = r.doc.shelves as Record<string, PackedStop> | undefined;
  console.log(`${quickly(Game.open(rig(), doc, shelves)).digest()} ${quickly(Game.open(rig(), doc)).digest()}`);
}
keeper.close();
