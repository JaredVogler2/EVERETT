// Opens the door.
import './play/ui.css';
import GameWorker from './worker/host.ts?worker&inline';
import ShopWorker from './worker/shop.ts?worker&inline';
import { createSound } from './audio/index.ts';
import { App, type Parts } from './play/app.ts';
import { silence } from './play/silence.ts';
import { lookFor, makeFigure, makeHands } from './render/people/index.ts';
import type { Tier } from './render/stage.ts';

const q = new URLSearchParams(location.search);
async function open() {
  const parts: Parts = { sound: q.has('silent') ? silence() : createSound(), figure: q.has('standins') ? undefined : makeFigure, hands: makeHands, look: lookFor, shop: q.has('nothreads') ? null : () => new ShopWorker(), game: q.has('nothreads') ? null : () => new GameWorker() };
  const app = new App(document.querySelector('canvas')!, document.querySelector('#ui')!, parts); if (q.has('read')) { app.settings.mode = 'read'; app.wear(); }
  app.rush = Number(q.get('rush')) || 1; app.light((q.get('tier') as Tier | null) ?? undefined); app.start();
  (window as unknown as { everett: App }).everett = app;
  let f = await app.link.ask({ k: 'start', seed: Number(q.get('seed')) || 1, ...(q.has('from') ? { scene: q.get('from')! } : {}) });
  // `do=a,b,c` opens the door on a moment further in. `until=name` stops at the first question of that name.
  const said = (q.get('do') ?? '').split(',').filter(Boolean), until = q.get('until'); for (const a of said) f = await app.link.ask({ k: 'act', a }); for (let i = 0; until && i < 400 && f.view.key !== until && !f.view.key.endsWith('/' + until); i++) f = await app.link.ask({ k: 'act', a: await app.link.ask({ k: 'habit' }) });
  await app.begin(f, !said.length && !until);
}
void open();
