/**
 * The page's clocks, taken over for a frame-stepped capture: after
 * `takeClocks` runs in the page, `requestAnimationFrame`, `performance.now`,
 * `Date.now`, timers and CSS animations all move only when `__step` is called,
 * exactly the milliseconds it is given. Serialised into the page by
 * Playwright, so it may use nothing from outside its own body.
 */

export type FrameCallback = (time: number) => void;

export interface Stepper {
  __step?: (ms: number) => void;
  __styleFrame?: { ready: boolean; time: number; reset: () => void };
}

/** Takes every clock the page has: from here on time moves only when stepped. */
export function takeClocks(): void {
  interface Timer {
    readonly id: number;
    at: number;
    readonly every: number | null;
    readonly run: () => void;
  }
  const page = globalThis as unknown as Stepper & {
    requestAnimationFrame: (callback: FrameCallback) => number;
    cancelAnimationFrame: (id: number) => void;
    setTimeout: (run: () => void, ms?: number) => number;
    clearTimeout: (id: number) => void;
    setInterval: (run: () => void, ms?: number) => number;
    clearInterval: (id: number) => void;
    performance: { now: () => number };
    Date: { now: () => number };
    document: {
      getAnimations: () => { pause: () => void; currentTime: number | null; playState: string }[];
    };
  };
  const frames = new Map<number, FrameCallback>();
  let nextFrame = 1;
  const timers = new Map<number, Timer>();
  let nextTimer = 1_000_000;
  let now = page.performance.now();
  const wall = page.Date.now() - now;
  const played = new WeakMap<object, number>();

  page.requestAnimationFrame = (callback) => {
    const id = nextFrame;
    nextFrame += 1;
    frames.set(id, callback);
    return id;
  };
  page.cancelAnimationFrame = (id) => {
    frames.delete(id);
  };
  page.setTimeout = (run, ms = 0) => {
    const id = nextTimer;
    nextTimer += 1;
    timers.set(id, { id, at: now + ms, every: null, run });
    return id;
  };
  page.setInterval = (run, ms = 0) => {
    const id = nextTimer;
    nextTimer += 1;
    timers.set(id, { id, at: now + Math.max(ms, 1), every: Math.max(ms, 1), run });
    return id;
  };
  page.clearTimeout = (id) => {
    timers.delete(id);
  };
  page.clearInterval = page.clearTimeout;
  page.performance.now = () => now;
  page.Date.now = () => wall + now;
  page.__step = (ms) => {
    now += ms;
    for (;;) {
      const due = [...timers.values()]
        .filter((timer) => timer.at <= now)
        .sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (due === undefined) break;
      if (due.every === null) timers.delete(due.id);
      else due.at += due.every;
      due.run();
    }
    const callbacks = [...frames.values()];
    frames.clear();
    for (const callback of callbacks) callback(now);
    /* CSS transitions and animations, held and moved on by the same step. */
    for (const animation of page.document.getAnimations()) {
      if (animation.playState === 'finished') continue;
      animation.pause();
      const at = (played.get(animation) ?? -ms) + ms;
      played.set(animation, at);
      animation.currentTime = at;
    }
  };
}
