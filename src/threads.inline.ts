// The same people as in threads.ts, for a page that is only one file.
export { default as GameWorker } from './worker/host.ts?worker&inline';
export { default as ShopWorker } from './worker/shop.ts?worker&inline';
export { default as MillWorker } from './worker/bounce.ts?worker&inline';
export { default as FoundryWorker } from './audio/foundry.worker.ts?worker&inline';

import { carried as surfaces } from './render/matter.ts';
import { carried as people } from './render/people/data.ts';

// Keep the maps local to the page. The shop receives the bytes of each body
// from the main thread in exactly the same way as in the static build.
const assets = document.getElementById('everett-assets');
if (assets) {
  const files: Record<string, string> = JSON.parse(assets.textContent!);
  for (const [path, address] of Object.entries(files)) {
    (path.startsWith('people/') ? people : surfaces)[path] = address;
  }
  assets.remove();
}
