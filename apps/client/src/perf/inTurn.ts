/**
 * Works through a long job one step to a task, so a frame or a tap gets in
 * between. A step is whatever the job does before it yields.
 */

import { worldPending } from './worldLoad.ts';

/** Runs `next` as a task of its own. */
type Pass = (next: () => void) => void;

/*
 * A timer set from a timer waits four milliseconds. While he plays that is
 * room for a frame; behind the door nobody is waiting for one, and it was
 * four milliseconds of nothing after every step.
 */
const later: Pass = (next) => {
  setTimeout(next, 0);
};

function atOnce(): { readonly pass: Pass; readonly end: () => void } {
  const { port1, port2 } = new MessageChannel();
  return {
    pass: (next) => {
      port1.onmessage = next;
      port2.postMessage(null);
    },
    end: () => port1.close(),
  };
}

export function inTurn(job: Generator<undefined, void>): Promise<void> {
  const quick = atOnce();
  return new Promise<void>((done, failed) => {
    const next = (): void => {
      try {
        if (job.next().done === true) done();
        else (worldPending() ? quick.pass : later)(next);
      } catch (error) {
        failed(error instanceof Error ? error : new Error(String(error)));
      }
    };
    next();
  }).finally(quick.end);
}
