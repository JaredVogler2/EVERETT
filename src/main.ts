// Opens the door.
import './play/ui.css';
import './play/controls.css';
import { FoundryWorker, GameWorker, MillWorker, ShopWorker } from './threads.ts';
import { createSound } from './audio/index.ts';
import { App, type Parts } from './play/app.ts';
import { Edge } from './play/pause/index.ts';
import { lend } from './play/settings.ts';
import { silence } from './play/silence.ts';
import { lookFor, makeFigure, makeHands } from './render/people/index.ts';
import type { Tier } from './render/stage.ts';

const q = new URLSearchParams(location.search);
/** An address with one of these in it opens on a moment, for a test or a picture. Nobody comes in by the door then, and nobody's own towns are read or written. */
const idle = ['from', 'until', 'do', 'seed'].some(k => q.has(k));
async function open() {
  if (idle) document.querySelector('#door')?.remove();
  const parts: Parts = { sound: q.has('silent') ? silence() : createSound(FoundryWorker ? { worker: () => new FoundryWorker!() } : {}), figure: q.has('standins') ? undefined : makeFigure, hands: makeHands, look: lookFor, shop: q.has('nothreads') ? null : () => new ShopWorker(), game: q.has('nothreads') ? null : () => new GameWorker(), mill: q.has('nothreads') || q.has('nobounce') ? null : () => new MillWorker() };
  const app = new App(document.querySelector('canvas')!, document.querySelector('#ui')!, parts);
  // A machine that cannot draw, or an address that asks for words, is not somebody changing how they like it.
  lend(app.settings.mode); if (q.has('read')) { app.settings.mode = 'read'; app.wear(); }
  app.rush = Number(q.get('rush')) || 1; app.byHand = q.has('hand');
  // A reader needs the game worker, but no graphics context, model shop or texture atlas.
  const light = () => app.light((q.get('tier') as Tier | null) ?? undefined);
  const reading = app.settings.mode === 'read';
  if (!reading && light()) lend(null);
  app.start();
  (window as unknown as { everett: App }).everett = app;
  app.doors.bench = a => void app.sit(a, a ? { at: 'child' } : undefined); app.doors.loom = a => void app.sit(a, { place: String(a?.with?.place ?? '') || undefined, ahead: Number(a?.with?.ahead) || undefined }); const edge = new Edge(app, idle, reading ? light : null); if (!idle) { await edge.comeIn(); return; }
  let f = await app.link.ask({ k: 'start', seed: Number(q.get('seed')) || 1, ...(q.has('from') ? { scene: q.get('from')! } : {}), ...(q.has('carry') ? { carry: q.get('carry')!.split(',') } : {}) });
  // `do=a,b,c` opens the door on a moment further in. `until=name` stops at the first question of that name.
  // `do=nell:wheel` keeps an answer for the question called nell. Everything else is whatever that person would have done.
  const said = (q.get('do') ?? '').split(',').filter(Boolean), until = q.get('until'), kept = new Map(said.filter(a => a.includes(':')).map(a => a.split(':') as [string, string]));
  for (const a of said) if (!a.includes(':')) f = await app.link.ask({ k: 'act', a });
  for (let i = 0; until && i < 400 && f.view.key !== until && !f.view.key.endsWith('/' + until); i++) { const a = kept.get(f.view.key.replace(/^.*\//, '')); f = await app.link.ask({ k: 'act', a: a && f.view.acts.some(x => x.id === a) ? a : await app.link.ask({ k: 'habit' }) }); }
  await app.begin(f, !said.length && !until);
}
void open();
