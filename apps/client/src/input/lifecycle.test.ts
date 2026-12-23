import { afterEach, describe, expect, it } from 'vitest';
import { holdDismiss, resetDismiss } from '../ui/dismissStack.ts';
import {
  holdInput,
  inputSuspended,
  installInputLifecycle,
  onFreed,
  onRest,
  type RestReason,
} from './lifecycle.ts';
import { StickMachine } from './stick.ts';
import { KeyMachine } from './keys.ts';

/** A stand-in for `window` and `document`: an event target with a size. */
class FakeWindow extends EventTarget {
  innerWidth = 390;
  innerHeight = 844;
}
class FakeDocument extends EventTarget {
  visibilityState = 'visible';
}

function touchEvent(type: string, left: number): Event {
  return Object.assign(new Event(type), { touches: { length: left } });
}

interface World {
  readonly win: FakeWindow;
  readonly doc: FakeDocument;
  readonly reasons: RestReason[];
  readonly stop: () => void;
}

function world(): World {
  const win = new FakeWindow();
  const doc = new FakeDocument();
  const reasons: RestReason[] = [];
  const uninstall = installInputLifecycle(win, doc);
  const stopRest = onRest((reason) => reasons.push(reason));
  return {
    win,
    doc,
    reasons,
    stop: () => {
      stopRest();
      uninstall();
    },
  };
}

let open: World | null = null;
afterEach(() => {
  open?.stop();
  open = null;
  resetDismiss();
});

describe('everything that puts the controls to rest', () => {
  it.each([
    ['the window losing focus', 'blur', 'away'],
    ['the page being put away', 'pagehide', 'away'],
    ["the browser's own menu", 'contextmenu', 'menu'],
  ] as const)('%s', (_, type, reason) => {
    open = world();
    open.win.dispatchEvent(new Event(type));
    expect(open.reasons).toEqual([reason]);
  });

  it('the page being hidden, and coming back', () => {
    open = world();
    open.doc.visibilityState = 'hidden';
    open.doc.dispatchEvent(new Event('visibilitychange'));
    expect(inputSuspended()).toBe(true);
    open.doc.visibilityState = 'visible';
    open.doc.dispatchEvent(new Event('visibilitychange'));
    expect(inputSuspended()).toBe(false);
    expect(open.reasons).toEqual(['away', 'away']);
  });

  it('the phone being turned, but not a browser bar sliding away', () => {
    open = world();
    open.win.innerHeight = 780;
    open.win.dispatchEvent(new Event('resize'));
    expect(open.reasons).toEqual([]);
    open.win.innerWidth = 844;
    open.win.innerHeight = 390;
    open.win.dispatchEvent(new Event('resize'));
    open.win.dispatchEvent(new Event('orientationchange'));
    expect(open.reasons).toEqual(['turn']);
  });

  it('the last finger leaving the glass, but not one of two', () => {
    open = world();
    open.win.dispatchEvent(touchEvent('touchend', 1));
    expect(open.reasons).toEqual([]);
    open.win.dispatchEvent(touchEvent('touchcancel', 0));
    open.win.dispatchEvent(touchEvent('touchend', 0));
    expect(open.reasons).toEqual(['fingers-up', 'fingers-up']);
  });

  it('a sheet opening, and closing, and nothing steering in between', () => {
    open = world();
    const close = holdDismiss();
    expect(open.reasons).toEqual(['overlay']);
    expect(inputSuspended()).toBe(true);
    close();
    expect(open.reasons).toEqual(['overlay', 'overlay']);
    expect(inputSuspended()).toBe(false);
  });

  it('a full-screen card that is not a sheet, held and let go', () => {
    open = world();
    const release = holdInput();
    expect(inputSuspended()).toBe(true);
    release();
    release();
    expect(inputSuspended()).toBe(false);
    expect(open.reasons).toEqual(['overlay', 'overlay']);
  });

  it('says when the last of two cards has gone, after every control has rested', () => {
    open = world();
    const { reasons } = open;
    const rested: number[] = [];
    const stop = onFreed(() => rested.push(reasons.length));
    const first = holdInput();
    const second = holdDismiss();
    first();
    expect(rested).toEqual([]);
    second();
    expect(rested).toEqual([4]);
    stop();
  });

  it('stops listening when the last screen using it leaves', () => {
    const first = world();
    const second = world();
    first.stop();
    second.win.dispatchEvent(new Event('blur'));
    /* The listeners belong to the first window installed; they are still up. */
    first.win.dispatchEvent(new Event('blur'));
    expect(second.reasons).toEqual(['away']);
    second.stop();
    first.win.dispatchEvent(new Event('blur'));
    expect(second.reasons).toEqual(['away']);
  });
});

describe('a held control through each of those', () => {
  it.each(['blur', 'pagehide', 'contextmenu'])('a held stick and a held key rest on %s', (type) => {
    open = world();
    const stick = new StickMachine();
    const keys = new KeyMachine();
    const stop = onRest(() => {
      stick.reset();
      keys.clear();
    });
    stick.press({ id: 1, x: 0, y: 0, kind: 'touch', primary: true });
    stick.move(1, 38, 0);
    keys.press({ code: 'KeyW', key: 'w' }, false);
    open.win.dispatchEvent(new Event(type));
    expect(stick.vector).toEqual({ x: 0, z: 0, run: false });
    expect(keys.vector).toEqual({ x: 0, z: 0, run: false });
    stop();
  });
});
