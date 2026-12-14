/**
 * The rota, turned into people a place can draw and a line a screen can say.
 *
 * `staffCrowd` takes a place's crowd (Lane 1's `PlaceCrowdDef`, which the
 * client's `PlacePeople` draws) and puts the staff in it from the rota: who
 * is at each post this minute, in their costume, at the post's own anchor.
 * Somebody off shift is simply not in it, which is the whole point: the Mend
 * at three in the morning has its night nurses, not its day ones.
 *
 * `whoIsOn` is the same answer in words, for the "who's on" line on a place
 * panel or a desk: who is at each post and until when.
 */

import {
  WORKERS,
  WORKPLACES,
  type PlaceCrowdDef,
  type RoundsDef,
  type StanderDef,
  type WorkerDef,
  type WorkplaceDef,
} from '@roomate/content';
import {
  dressForShift,
  nextShiftAfter,
  presentAtMinute,
  rotaMinute,
  shiftAtMinute,
  type PresentWorker,
} from './rota.js';
import type { SimClock } from '../clock/clock.js';

/** Degrees, from an interior object's rotation (already in degrees). */
function facingOf(rotation: number): number {
  return ((rotation % 360) + 360) % 360;
}

/**
 * A place's crowd with its staff taken from the rota at an absolute minute.
 *
 * - A `staff-spot` post puts whoever is on it at the spot's object, facing
 *   the way it faces, with busy paws.
 * - A `rounds` post puts whoever is on it on that round, keeping the round's
 *   id so an escort who leads the player is still found, whoever is walking
 *   it tonight.
 * - Rounds the rota does not cover are left as they were; rounds it covers
 *   with nobody on are dropped. An escort with nobody walking is dropped too.
 */
export function staffCrowd(
  base: PlaceCrowdDef,
  workplace: WorkplaceDef,
  minute: number,
  rounds: Readonly<Record<string, RoundsDef>>,
  workers: readonly WorkerDef[] = WORKERS,
  workplaces: readonly WorkplaceDef[] = WORKPLACES,
): PlaceCrowdDef {
  const present = presentAtMinute(workplace.id, minute, workers, workplaces);
  const at = (postId: string): PresentWorker | undefined =>
    present.find((entry) => entry.state.postId === postId);

  const posted: StanderDef[] = [];
  const walkers: RoundsDef[] = [];
  const covered = new Set<string>();
  for (const post of workplace.posts) {
    const anchor = post.anchor;
    const here = at(post.id);
    if (anchor.kind === 'staff-spot') {
      const spot = base.interior.objects.find((object) => object.id === anchor.objectId);
      if (spot === undefined || here === undefined) continue;
      posted.push({
        id: `${workplace.id}/${post.id}`,
        model: here.worker.model,
        x: spot.x,
        z: spot.z,
        facing: facingOf(spot.rotation),
        busy: here.state.kind === 'on-post',
        ...(here.worker.build === undefined ? {} : { build: here.worker.build }),
        worn: dressForShift({}, here.state.costume),
      });
    }
    if (anchor.kind === 'rounds') {
      const round = rounds[anchor.roundsId];
      if (round === undefined) continue;
      covered.add(round.id);
      if (here === undefined) continue;
      walkers.push({
        id: round.id,
        pace: round.pace,
        stops: round.stops,
        name: here.worker.name,
        role: here.worker.role,
        model: here.worker.model,
        ...(here.worker.build === undefined ? {} : { build: here.worker.build }),
        worn: dressForShift({}, here.state.costume),
      });
    }
  }

  const kept = base.walkers.filter((walker) => !covered.has(walker.id));
  const allWalkers = [...kept, ...walkers];
  const escort =
    base.escort !== undefined && allWalkers.some((walker) => walker.id === base.escort?.walkerId)
      ? base.escort
      : undefined;
  return {
    interior: base.interior,
    posted: [...base.posted, ...posted],
    walkers: allWalkers,
    visitors: base.visitors,
    ...(base.queues === undefined ? {} : { queues: base.queues }),
    ...(escort === undefined ? {} : { escort }),
  };
}

/** One line of "who's on": a post, who is working it, until when. */
export interface OnDuty {
  readonly postId: string;
  readonly postLabel: string;
  readonly name: string;
  readonly role: string;
  /** Minute of the day their shift ends. */
  readonly untilMinute: number;
  /** True while they are on a break: back at the post soon. */
  readonly onBreak: boolean;
}

/** Who is working each post at a workplace on this clock, posts in their own order. */
export function whoIsOn(
  workplaceId: string,
  clock: SimClock,
  workers: readonly WorkerDef[] = WORKERS,
  workplaces: readonly WorkplaceDef[] = WORKPLACES,
): readonly OnDuty[] {
  const workplace = workplaces.find((place) => place.id === workplaceId);
  if (workplace === undefined) return [];
  const minute = rotaMinute(clock);
  const present = presentAtMinute(workplaceId, minute, workers, workplaces);
  const lines: OnDuty[] = [];
  for (const post of workplace.posts) {
    if (post.id === workplace.breakPostId) continue;
    for (const entry of present) {
      const shift = shiftAtMinute(entry.worker, minute);
      if (shift === undefined || shift.shift.postId !== post.id) continue;
      lines.push({
        postId: post.id,
        postLabel: post.label,
        name: entry.worker.name,
        role: entry.worker.role,
        untilMinute: shift.end % 1440,
        onBreak: entry.state.kind === 'on-break',
      });
    }
  }
  return lines;
}

/** When the next person starts at a post, as a minute of the day, or null within a week. */
export function nextOnAt(
  workplaceId: string,
  postId: string,
  clock: SimClock,
  workers: readonly WorkerDef[] = WORKERS,
): { readonly name: string; readonly minuteOfDay: number; readonly day: number } | null {
  const minute = rotaMinute(clock);
  let best: { name: string; start: number; day: number } | null = null;
  for (const worker of workers) {
    const mine = {
      ...worker,
      rota: worker.rota.filter(
        (shift) => shift.workplaceId === workplaceId && shift.postId === postId,
      ),
    };
    if (mine.rota.length === 0) continue;
    const next = nextShiftAfter(mine, minute);
    if (next !== undefined && (best === null || next.start < best.start)) {
      best = { name: worker.name, start: next.start, day: next.day };
    }
  }
  return best === null ? null : { name: best.name, minuteOfDay: best.start % 1440, day: best.day };
}
