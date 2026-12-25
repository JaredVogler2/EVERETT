// Opens the door.
import './play/ui.css';
import GameWorker from './worker/host.ts?worker&inline';
import ShopWorker from './worker/shop.ts?worker&inline';
import { App, type Parts } from './play/app.ts';
import { silence } from './play/silence.ts';
import type { Tier } from './render/stage.ts';

const q = new URLSearchParams(location.search);
async function open() {
  const parts: Parts = { sound: silence(), shop: q.has('nothreads') ? null : () => new ShopWorker(), game: q.has('nothreads') ? null : () => new GameWorker() };
  const app = new App(document.querySelector('canvas')!, document.querySelector('#ui')!, parts); if (q.has('read')) { app.settings.mode = 'read'; app.wear(); }
  app.rush = Number(q.get('rush')) || 1; app.light((q.get('tier') as Tier | null) ?? undefined); app.start();
  (window as unknown as { everett: App }).everett = app;
  const f = await app.link.ask({ k: 'start', seed: Number(q.get('seed')) || 1, ...(q.has('from') ? { scene: q.get('from')! } : {}) }); await app.begin(f, true);
}
void open();
