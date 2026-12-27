import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Shop } from '../src/play/shopfront.ts';

function silent() {
  let stopped = false;
  const worker = { postMessage() {}, terminate() { stopped = true; } } as unknown as Worker;
  const shop = new Shop(() => worker);
  return { worker, shop, stopped: () => stopped };
}

test('closing a model shop releases every order without restarting it locally', async () => {
  const { shop, stopped } = silent();
  const orders = [shop.cut('wheelhouse'), shop.cut('shipWheel')];
  assert.equal(shop.owing, 2);
  shop.close();
  assert.ok(stopped());
  assert.deepEqual(await Promise.all(orders), [null, null]);
  assert.equal(await shop.cut('bellCord'), null);
  assert.equal(shop.built, 0);
  assert.equal(shop.owing, 0);
});
test('a model worker failing to receive or to send makes the orders again locally', async () => {
  for (const send of [true, false]) {
    const { shop, worker, stopped } = silent();
    const first = shop.cut('bellCord', undefined, true);
    if (send) worker.postMessage = () => { throw new Error('closed'); };
    const second = shop.cut('shipWheel');
    if (!send) worker.onmessageerror?.(new MessageEvent('messageerror'));
    const [cord, wheel] = await Promise.all([first, second]);
    assert.ok(stopped() && cord?.index.length && wheel?.index.length);
    assert.equal(shop.owing, 0);
    assert.equal(await shop.cut('bellCord'), cord);
    assert.equal(shop.built, 2);
    assert.equal(cord.flat, undefined);
    assert.ok((await shop.cut('bellCord', undefined, true, true))?.flat);
    shop.close();
  }
});
