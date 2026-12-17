/**
 * Film 4's copy of film 2's page clock (`tools/film2/pageClock.ts`), whose
 * step takes its length: film 4 is drawn at 24 frames a second, so each
 * step is a twenty-fourth.
 *
 * Runs in the page before any of its scripts: a stepped clock, animation
 * frames only on a step, and a seeded random, so every run of a shot draws
 * the same frames. The same take-over as film 3's (`tools/film3/render.ts`).
 * Serialised into the page with `toString()`: it may use nothing from
 * outside its own body.
 */
export function takeClock(): void {
  type Callback = (time: number) => void;
  const page = globalThis as unknown as {
    requestAnimationFrame: (cb: Callback) => number;
    cancelAnimationFrame: (id: number) => void;
    performance: { now: () => number };
    Date: DateConstructor;
    Math: Math;
    __filmStep?: (ms?: number) => void;
  };
  let now = 1000;
  const start = Date.UTC(2026, 11, 18, 9, 0, 0);
  let queue: { id: number; cb: Callback }[] = [];
  let next = 1;
  page.requestAnimationFrame = (cb) => {
    next += 1;
    queue.push({ id: next, cb });
    return next;
  };
  page.cancelAnimationFrame = (id) => {
    queue = queue.filter((q) => q.id !== id);
  };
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
  let seed = 0x2f6e2b1;
  page.Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  page.__filmStep = (ms = 1000 / 30) => {
    now += ms;
    const due = queue;
    queue = [];
    for (const { cb } of due) cb(now);
  };
}
