/** What one task may take before a frame or a tap gets its turn, milliseconds: a quarter of a frame at 60. */
const TASK_MS = 4;

/**
 * Works through a long job a few steps to a task, so a frame or a tap gets in
 * between. A step is whatever the job does before it yields; short ones share
 * a task, because a browser leaves four milliseconds between two of those.
 */
export function inTurn(job: Generator<undefined, void>): Promise<void> {
  return new Promise<void>((done, failed) => {
    const next = (): void => {
      const began = performance.now();
      try {
        do {
          if (job.next().done === true) {
            done();
            return;
          }
        } while (performance.now() - began < TASK_MS);
        setTimeout(next, 0);
      } catch (error) {
        failed(error instanceof Error ? error : new Error(String(error)));
      }
    };
    next();
  });
}
