/// <reference lib="dom" />
/**
 * The one page clock for every film. It runs in the page before any of its
 * scripts: nothing in the game moves until it is stepped, and everything
 * then moves by the same amount, so real play with the HUD, the phone and
 * the city map keeps time with the 3D however long a frame takes to draw.
 *
 * Taken over: animation frames, `performance.now`, `Date`, timers of 20 ms
 * and up, event time stamps, CSS animations and transitions (their end
 * events still fire), and random numbers. Left alone: network, workers,
 * messages, and timers under 20 ms, which loaders and React use to give way.
 *
 * Serialised into the page with `toString()`: nothing from outside its body.
 */
export function takeClock(): void {
  type Frame = (time: number) => void;
  interface Timer {
    readonly id: number;
    due: number;
    readonly every: number | null;
    readonly run: () => void;
  }
  const page = globalThis as unknown as {
    requestAnimationFrame: (cb: Frame) => number;
    cancelAnimationFrame: (id: number) => void;
    setTimeout: (cb: unknown, ms?: number, ...args: unknown[]) => number;
    setInterval: (cb: unknown, ms?: number, ...args: unknown[]) => number;
    clearTimeout: (id?: number) => void;
    clearInterval: (id?: number) => void;
    performance: { now: () => number };
    Date: DateConstructor;
    Math: Math;
    Event: { prototype: object };
    __filmStep?: (ms: number) => void;
    __filmNow?: () => number;
    __filmSeed?: (from: number) => void;
  };
  /** Under this a timer is somebody giving way, not a wait anyone sees. */
  const GIVE_WAY = 20;
  let now = 1000;
  const start = Date.UTC(2026, 11, 18, 9, 0, 0);

  let queue: { id: number; cb: Frame }[] = [];
  let next = 1;
  page.requestAnimationFrame = (cb) => {
    next += 1;
    queue.push({ id: next, cb });
    return next;
  };
  page.cancelAnimationFrame = (id) => {
    queue = queue.filter((q) => q.id !== id);
  };

  /* Ids far above the browser's own, so either kind can be cleared by either call. */
  let timerId = 1_000_000_000;
  const timers = new Map<number, Timer>();
  const realSet = page.setTimeout.bind(globalThis);
  const realEvery = page.setInterval.bind(globalThis);
  const realClear = page.clearTimeout.bind(globalThis);
  const later = (cb: unknown, ms: number, repeat: boolean, args: unknown[]): number => {
    timerId += 1;
    const run = (): void => {
      if (typeof cb === 'function') (cb as (...a: unknown[]) => void)(...args);
    };
    timers.set(timerId, { id: timerId, due: now + ms, every: repeat ? ms : null, run });
    return timerId;
  };
  page.setTimeout = (cb, ms = 0, ...args) =>
    ms < GIVE_WAY ? realSet(cb, ms, ...args) : later(cb, ms, false, args);
  page.setInterval = (cb, ms = 0, ...args) =>
    ms < GIVE_WAY ? realEvery(cb, ms, ...args) : later(cb, ms, true, args);
  const clear = (id?: number): void => {
    if (id === undefined) return;
    if (!timers.delete(id)) realClear(id);
  };
  page.clearTimeout = clear;
  page.clearInterval = clear;

  page.performance.now = () => now;
  const RealDate = page.Date;
  const Fixed = function (this: unknown, ...args: unknown[]): Date | string {
    if (!(this instanceof Fixed)) return new RealDate(start + now).toString();
    return args.length === 0 ? new RealDate(start + now) : new RealDate(...(args as [number]));
  } as unknown as DateConstructor;
  Object.setPrototypeOf(Fixed, RealDate);
  Object.defineProperty(Fixed, 'prototype', { value: RealDate.prototype });
  Fixed.now = () => start + now;
  page.Date = Fixed;
  Object.defineProperty(page.Event.prototype, 'timeStamp', { get: () => now });

  let seed = 0x1f1e2b1;
  page.Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* A shot starts at a set moment with a set chance, however long its place took to load. */
  page.__filmNow = () => now;
  page.__filmSeed = (from) => {
    seed = from;
  };

  const played = new WeakMap<Animation, number>();
  const moveCss = (ms: number): void => {
    for (const animation of document.getAnimations()) {
      const before = played.get(animation);
      if (animation.playState === 'finished' || animation.playState === 'idle') continue;
      /* One the page itself holds still stays still. */
      if (before === undefined && animation.playState === 'paused') continue;
      if (before === undefined) animation.pause();
      const at = before === undefined ? 0 : before + ms;
      played.set(animation, at);
      const end = Number(animation.effect?.getComputedTiming().endTime ?? Infinity);
      if (at >= end && Number.isFinite(end)) {
        played.delete(animation);
        animation.finish();
      } else animation.currentTime = at;
    }
  };

  page.__filmStep = (ms) => {
    now += ms;
    /* In the order they fall due; one that sets another waits for its own time. */
    const due = [...timers.values()].filter((t) => t.due <= now).sort((a, b) => a.due - b.due);
    for (const timer of due) {
      if (!timers.has(timer.id)) continue;
      if (timer.every === null) timers.delete(timer.id);
      else timer.due = Math.max(now, timer.due + timer.every);
      timer.run();
    }
    const frames = queue;
    queue = [];
    for (const { cb } of frames) cb(now);
    moveCss(ms);
  };
}
