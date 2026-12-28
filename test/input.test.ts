import { strict as assert } from 'node:assert';
import { test, type TestContext } from 'node:test';
import { Input } from '../src/play/input.ts';

function controls(t: TestContext) {
  let at = 100;
  const sky = new EventTarget(), glass = Object.assign(new EventTarget(), {
    clientWidth: 390, clientHeight: 844, hidden: false, setPointerCapture() {},
  });
  const restore = (obj: object, key: string, value: unknown) => {
    const was = Object.getOwnPropertyDescriptor(obj, key);
    Object.defineProperty(obj, key, { configurable: true, value });
    t.after(() => { if (was) Object.defineProperty(obj, key, was); else Reflect.deleteProperty(obj, key); });
  };
  const pad = { live: false, x: 0, y: 0, click: false };
  restore(globalThis, 'window', sky);
  restore(navigator, 'getGamepads', () => pad.live ? [{
    connected: true, axes: [pad.x, pad.y, 0, 0],
    buttons: Array.from({length: 16}, (_, i) => ({ pressed: i === 11 && pad.click })),
  }] : []);
  restore(performance, 'now', () => at);
  const events: string[] = [], zoom: number[] = [];
  const input = new Input(glass as unknown as HTMLElement, {
    zoom: by => { zoom.push(by); return true; },
    look: () => events.push('look'), tap: () => events.push('tap'), recenter: () => events.push('home'),
    first: () => {}, key: () => false, pick: () => {}, choose: () => {}, back: () => {},
  });
  t.after(() => input.dispose());
  return {
    input, events, pad, sky, zoom,
    wheel: (deltaY: number, ctrlKey = false) => !glass.dispatchEvent(Object.assign(new Event('wheel', {cancelable: true}), {deltaY, ctrlKey, deltaMode: 0})),
    wait: (dt: number) => at += dt,
    key: (key: string) => sky.dispatchEvent(Object.assign(new Event('keydown'), {key,shiftKey:true})),
    send: (type: string, id = 1, y = 120, x = 30) => glass.dispatchEvent(Object.assign(new Event(type), {
      pointerId: id, pointerType: 'touch', clientX: x, clientY: y,
    })),
  };
}

test('letting go with the other finger never turns a walk into an answer', t => {
  const { input, events, send } = controls(t);
  for (const first of [1,2]) {
    send('pointerdown',1); send('pointerdown',2); send('pointermove',2,80);
    assert.ok(input.forward > 0);
    send('pointerup',first);
    assert.equal(input.forward,0);
    send('pointerup',3-first);
  }
  assert.deepEqual(events,[]);
});

test('a short tap answers once, a still hold recenters, and neither follows a drag', t => {
  const { events, send, wait } = controls(t);
  send('pointerdown'); wait(599); send('pointerup');
  send('pointerdown'); wait(600); send('pointerup'); send('lostpointercapture');
  send('pointerdown'); send('pointermove',1,95); wait(800); send('pointerup');
  send('pointerdown'); send('pointerup',1,153);
  assert.deepEqual(events, ['tap','home','look']);
});

test('an interruption releases a pointing hand and the keys that move the player', t => {
  const { events, input, send, key, sky } = controls(t);
  for (const type of ['blur','pause','pointercancel','lostpointercapture']) {
    send('pointerdown');
    if (type === 'pause' || type === 'blur') {
      key('w'); input.update(.03);
      assert.equal(input.forward,1);
      if (type === 'pause') { input.off = true; input.off = false; }
      else sky.dispatchEvent(new Event('blur'));
    } else send(type);
    send('pointerup'); input.update(.03);
    assert.equal(input.forward,0); assert.equal(input.quick,false);
  }
  assert.deepEqual(events,[]);
});

test('an unplugged stick cannot keep walking and clicking the right stick recenters once', t => {
  const { events, input, pad } = controls(t);
  pad.live = pad.click = true; pad.y = -.7; pad.x = .9;
  input.update(.03); input.update(.03);
  assert.equal(input.forward,.7); assert.equal(input.side,.9);
  pad.live = false; input.update(.03);
  assert.equal(input.forward,0); assert.equal(input.side,0);
  assert.deepEqual(events,['home']);
});

test('spreading and closing two fingers zooms without walking, turning or tapping', t => {
  const { input, events, send, zoom } = controls(t);
  for (const axis of ['vertical', 'horizontal']) {
    const start = zoom.length;
    const p = (type: string, id: number, d: number) =>
      send('pointer' + type, id, axis === 'vertical' ? 200 + d : 200, axis === 'vertical' ? 130 : 130 + d);
    p('down', 1, -55); p('down', 2, 55);
    p('move', 1, -90); input.update(.016);
    assert.equal(input.forward, 0, 'one half of the gesture arrives first');
    p('move', 2, 90); input.update(.016);
    assert.ok(zoom[start] > 0);
    assert.equal(input.forward, 0);
    p('move', 2, 38); p('move', 1, -38); input.update(.016);
    assert.ok(zoom.at(-1)! < 0);
    assert.equal(input.forward, 0);
    p('up', 2, 38); p('move', 1, -35); p('up', 1, -35);
    assert.deepEqual(events, []);
  }
});

test('two thumbs moving together still walk and a cancellation cannot leave a live zoom', t => {
  const { input, events, send, zoom, sky } = controls(t);
  for (const offset of [0, 100]) {
    send('pointerdown', 1, 200, 50); send('pointerdown', 2, 200 + offset, 95);
    send('pointermove', 1, 151, 50); send('pointermove', 2, 151 + offset, 95);
    input.update(.016);
    assert.ok(input.forward > 0);
    send('pointercancel', 1);
    send('pointerup', 2);
    assert.equal(input.forward, 0);
    assert.deepEqual(zoom, []);
  }
  send('pointerdown', 1, 200, 50); send('pointerdown', 2, 200, 120);
  send('pointermove', 1, 200, 22);
  sky.dispatchEvent(new Event('blur'));
  send('pointermove', 2, 200, 192); input.update(.1);
  assert.deepEqual(zoom, []);
  assert.deepEqual(events, []);
});

test('a mouse wheel can inspect a detail without stealing browser page zoom', t => {
  const { input, zoom, wheel } = controls(t);
  assert.equal(wheel(-120), true);
  assert.equal(wheel(120), true);
  assert.ok(zoom[0] > 0 && zoom[1] < 0);
  assert.equal(wheel(-120, true), false);
  input.off = true;
  assert.equal(wheel(-120), false);
  assert.equal(zoom.length, 2);
});
