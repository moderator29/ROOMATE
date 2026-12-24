/** The least and the most one task takes before a frame or a tap gets its turn, milliseconds. */
const LEAST_MS = 4;
const MOST_MS = 40;
/** Between those: this share of how long the last one had to wait for its own turn. */
const SHARE = 0.25;

/**
 * Works through a long job a few steps to a task, so a frame or a tap gets in
 * between. A step is whatever the job does before it yields. Where frames are
 * slow a task takes more of its turn: a fixed few milliseconds to each of them
 * made people half a minute late on a machine drawing three a second.
 */
export function inTurn(job: Generator<undefined, void>): Promise<void> {
  return new Promise<void>((done, failed) => {
    let ended = performance.now();
    const next = (): void => {
      const began = performance.now();
      const until = began + Math.min(MOST_MS, Math.max(LEAST_MS, (began - ended) * SHARE));
      try {
        do {
          if (job.next().done === true) {
            done();
            return;
          }
        } while (performance.now() < until);
        ended = performance.now();
        setTimeout(next, 0);
      } catch (error) {
        failed(error instanceof Error ? error : new Error(String(error)));
      }
    };
    next();
  });
}
