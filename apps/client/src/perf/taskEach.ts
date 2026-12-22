/**
 * Does a list of jobs one task at a time, so a frame or a tap gets in
 * between. Twenty sounds rendered in one go held a phone up for a third of a
 * second as a street scene began; one at a time, none is long enough to feel.
 */

/** Puts a job off to a task of its own. */
export type Later = (job: () => void) => void;

const nextTask: Later = (job) => {
  setTimeout(job, 0);
};

export function taskEach(jobs: readonly (() => void)[], later: Later = nextTask): void {
  let at = 0;
  const step = (): void => {
    const job = jobs[at];
    if (job === undefined) return;
    at += 1;
    /* Booked before the job runs, so one that throws does not strand the rest. */
    if (at < jobs.length) later(step);
    job();
  };
  if (jobs.length > 0) later(step);
}
