// The foundry, on its own thread. It puts its tools down every few
// milliseconds to see whether anybody has asked for something sooner.
import { Queue, type Asked, type Told_ } from './foundry.ts';

const here = self as unknown as DedicatedWorkerGlobalScope, queue = new Queue(), gate = new MessageChannel(); let busy = false;
gate.port1.onmessage = () => { if (queue.work(8, (id, made, why) => here.postMessage({ id, made, why } satisfies Told_, made ? [made.l.buffer as ArrayBuffer, ...(made.r ? [made.r.buffer as ArrayBuffer] : [])] : []))) gate.port2.postMessage(0); else busy = false; };
here.onmessage = (e: MessageEvent<Asked>) => {
  const q = e.data; if ('stop' in q) queue.drop(q.id); else if ('job' in q) queue.add(q.id, q.job, q.rank); else queue.raise(q.id, q.rank);
  if (!busy && queue.length) { busy = true; gate.port2.postMessage(0); }
};
