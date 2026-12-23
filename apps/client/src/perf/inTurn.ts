/**
 * Works through a long job one step to a task, so a frame or a tap gets in
 * between. A step is whatever the job does before it yields.
 */
export function inTurn(job: Generator<undefined, void>): Promise<void> {
  return new Promise<void>((done, failed) => {
    const next = (): void => {
      try {
        if (job.next().done === true) done();
        else setTimeout(next, 0);
      } catch (error) {
        failed(error instanceof Error ? error : new Error(String(error)));
      }
    };
    next();
  });
}
