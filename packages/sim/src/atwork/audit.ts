/**
 * The rota audit: everything that can be wrong with a set of rotas, found by
 * sweeping one whole sim week.
 *
 * The rules it holds (`docs/design/CAST-AT-WORK.md` §3):
 *
 * - every shift points at a workplace and a post that exist;
 * - no shift or break is empty or longer than a day, and every break sits
 *   inside its shift, at a workplace that has somewhere to take it;
 * - nobody works two shifts at once, and a cast character works as one
 *   person only;
 * - nobody is at a post more than an hour before it opens or after it shuts;
 * - a cover post is never empty while it is open;
 * - a post never holds more people than it has room for;
 * - two people on one model at one build are never at one workplace at once,
 *   so two of one model never read as one.
 *
 * Each problem is reported once, at the first minute it is seen. An empty
 * list is a rota that can ship.
 */

import {
  AT_WORK,
  CLOCK,
  DEFAULT_BUILD,
  WORK_WEEK,
  type CharacterId,
  type RotaShift,
  type WorkerDef,
  type WorkplaceDef,
} from '@roomate/content';
import {
  hourToMinute,
  occurrenceAt,
  onBreakAt,
  rotaOpenAtMinute,
  postHours,
  shiftAtMinute,
  spanMinutes,
  stateAtMinute,
} from './rota.js';

export type RotaIssue =
  | { readonly kind: 'unknown-workplace'; readonly workerId: string; readonly workplaceId: string }
  | {
      readonly kind: 'unknown-post';
      readonly workerId: string;
      readonly workplaceId: string;
      readonly postId: string;
    }
  | { readonly kind: 'bad-span'; readonly workerId: string; readonly shift: number }
  | { readonly kind: 'bad-break'; readonly workerId: string; readonly shift: number }
  | { readonly kind: 'no-break-post'; readonly workerId: string; readonly workplaceId: string }
  | { readonly kind: 'cast-twice'; readonly castId: CharacterId }
  | { readonly kind: 'worker-overlap'; readonly workerId: string; readonly minute: number }
  | {
      readonly kind: 'outside-hours';
      readonly workerId: string;
      readonly workplaceId: string;
      readonly postId: string;
      readonly minute: number;
    }
  | {
      readonly kind: 'uncovered';
      readonly workplaceId: string;
      readonly postId: string;
      readonly minute: number;
    }
  | {
      readonly kind: 'over-capacity';
      readonly workplaceId: string;
      readonly postId: string;
      readonly minute: number;
    }
  | {
      readonly kind: 'lookalike';
      readonly workplaceId: string;
      readonly workerIds: readonly [string, string];
      readonly minute: number;
    };

/** The checks that need no clock: does every line point at something real. */
function auditTables(
  workers: readonly WorkerDef[],
  workplaces: readonly WorkplaceDef[],
): RotaIssue[] {
  const issues: RotaIssue[] = [];
  const seenCast = new Set<CharacterId>();
  for (const worker of workers) {
    if (worker.castId !== undefined) {
      if (seenCast.has(worker.castId)) issues.push({ kind: 'cast-twice', castId: worker.castId });
      seenCast.add(worker.castId);
    }
    worker.rota.forEach((shift, index) => {
      issues.push(...auditShift(worker, shift, index, workplaces));
    });
  }
  return issues;
}

function auditShift(
  worker: WorkerDef,
  shift: RotaShift,
  index: number,
  workplaces: readonly WorkplaceDef[],
): RotaIssue[] {
  const workplace = workplaces.find((place) => place.id === shift.workplaceId);
  if (workplace === undefined) {
    return [{ kind: 'unknown-workplace', workerId: worker.id, workplaceId: shift.workplaceId }];
  }
  const issues: RotaIssue[] = [];
  if (!workplace.posts.some((post) => post.id === shift.postId)) {
    issues.push({
      kind: 'unknown-post',
      workerId: worker.id,
      workplaceId: workplace.id,
      postId: shift.postId,
    });
  }
  const length = spanMinutes(shift.from, shift.to);
  if (length === 0 || shift.days.length === 0) {
    issues.push({ kind: 'bad-span', workerId: worker.id, shift: index });
  }
  const breaks = shift.breaks ?? [];
  if (breaks.length > 0 && workplace.breakPostId === undefined) {
    issues.push({ kind: 'no-break-post', workerId: worker.id, workplaceId: workplace.id });
  }
  const shiftStart = hourToMinute(shift.from);
  for (const pause of breaks) {
    const offset =
      (((hourToMinute(pause.from) - shiftStart) % CLOCK.minutesPerDay) + CLOCK.minutesPerDay) %
      CLOCK.minutesPerDay;
    const pauseLength = spanMinutes(pause.from, pause.to);
    if (pauseLength === 0 || offset + pauseLength > length) {
      issues.push({ kind: 'bad-break', workerId: worker.id, shift: index });
    }
  }
  return issues;
}

/** Whether a post is open now, or will be within the set-up time, or was within the close-down. */
function withinWorkingHours(workplace: WorkplaceDef, postId: string, minute: number): boolean {
  const hours = postHours(workplace, postId);
  return (
    rotaOpenAtMinute(hours, minute) ||
    rotaOpenAtMinute(hours, minute + AT_WORK.setUpMinutes) ||
    rotaOpenAtMinute(hours, minute - AT_WORK.closeDownMinutes)
  );
}

function sameBody(a: WorkerDef, b: WorkerDef): boolean {
  const first = a.build ?? DEFAULT_BUILD;
  const second = b.build ?? DEFAULT_BUILD;
  return a.model === b.model && first.height === second.height && first.girth === second.girth;
}

/**
 * Sweep one week, a step at a time, and report every rule broken.
 *
 * Day 1 to day 7 is a whole week of weekdays, and a shift that began the
 * night before day 1 is found because the rota reads the day before too.
 */
export function auditRota(
  workers: readonly WorkerDef[],
  workplaces: readonly WorkplaceDef[],
): readonly RotaIssue[] {
  const issues = auditTables(workers, workplaces);
  if (issues.some((issue) => issue.kind === 'unknown-workplace')) return issues;

  const reported = new Set<string>();
  const report = (key: string, issue: RotaIssue): void => {
    if (reported.has(key)) return;
    reported.add(key);
    issues.push(issue);
  };

  const step = AT_WORK.auditStepMinutes;
  const weekMinutes = WORK_WEEK.days * CLOCK.minutesPerDay;
  for (let minute = 0; minute < weekMinutes; minute += step) {
    /* Who is where, this minute: workplace -> post -> workers. */
    const at = new Map<string, Map<string, WorkerDef[]>>();
    for (const worker of workers) {
      const running = worker.rota.filter((shift) => occurrenceAt(shift, minute) !== undefined);
      if (running.length > 1) {
        report(`overlap:${worker.id}`, { kind: 'worker-overlap', workerId: worker.id, minute });
      }
      const state = stateAtMinute(worker, minute, workplaces);
      if (state.kind !== 'on-post' && state.kind !== 'on-break') continue;
      const workplace = workplaces.find((place) => place.id === state.workplaceId);
      if (workplace === undefined) continue;
      const occurrence = shiftAtMinute(worker, minute);
      if (
        state.kind === 'on-post' &&
        occurrence !== undefined &&
        !onBreakAt(occurrence, minute) &&
        !withinWorkingHours(workplace, state.postId, minute)
      ) {
        report(`hours:${worker.id}:${state.workplaceId}:${state.postId}`, {
          kind: 'outside-hours',
          workerId: worker.id,
          workplaceId: state.workplaceId,
          postId: state.postId,
          minute,
        });
      }
      const posts = at.get(state.workplaceId) ?? new Map<string, WorkerDef[]>();
      at.set(state.workplaceId, posts);
      const onPost = posts.get(state.postId) ?? [];
      posts.set(state.postId, [...onPost, worker]);
    }

    for (const workplace of workplaces) {
      const posts = at.get(workplace.id);
      const everybody = posts === undefined ? [] : [...posts.values()].flat();
      for (const post of workplace.posts) {
        const here = posts?.get(post.id) ?? [];
        if (here.length > (post.capacity ?? 1)) {
          report(`capacity:${workplace.id}:${post.id}`, {
            kind: 'over-capacity',
            workplaceId: workplace.id,
            postId: post.id,
            minute,
          });
        }
        if (
          post.cover === true &&
          here.length === 0 &&
          rotaOpenAtMinute(postHours(workplace, post.id), minute)
        ) {
          report(`cover:${workplace.id}:${post.id}`, {
            kind: 'uncovered',
            workplaceId: workplace.id,
            postId: post.id,
            minute,
          });
        }
      }
      everybody.forEach((first, index) => {
        for (const second of everybody.slice(index + 1)) {
          if (!sameBody(first, second)) continue;
          report(`lookalike:${workplace.id}:${first.id}:${second.id}`, {
            kind: 'lookalike',
            workplaceId: workplace.id,
            workerIds: [first.id, second.id],
            minute,
          });
        }
      });
    }
  }
  return issues;
}
