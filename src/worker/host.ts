// The game, off the page's own thread. A long stretch of years never holds up
// a frame, and every answer arrives in the order it was asked for.
import { Host, type Request } from '../play/host.ts';

const here = self as unknown as DedicatedWorkerGlobalScope, gate = new MessageChannel(); let open: (() => void) | null = null;
gate.port1.onmessage = () => { const f = open; open = null; f?.(); };
const host = new Host(() => new Promise(r => { open = r; gate.port2.postMessage(0); }));
here.onmessage = (e: MessageEvent<{ id: number; ask?: Request; stop?: boolean }>) => {
  const { id, ask, stop } = e.data; if (stop) { host.stop(id); return; } if (!ask) return;
  host.ask(ask, id, (done, of, say) => here.postMessage({ id, done, of, say })).then(
    ok => here.postMessage({ id, ok }), (err: Error) => here.postMessage({ id, no: err.message, kind: err.name }));
};
here.postMessage({ id: 0, ok: 'here' });
