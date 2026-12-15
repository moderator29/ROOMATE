/**
 * Where the Landlord is: at home, at the office, on his way, or at the
 * flat's door with a reason (`packages/content/src/landlord/routine.ts`).
 *
 * A pure function of the clock, his state and the flat's, like the rota it
 * reads: nothing is stepped or stored, so the server and every device put
 * him in the same place. He is at the door only with a reason, and never
 * found standing in the roommates' rooms (the founder, 15 December).
 */

import {
  KEYHOLE_PLACE,
  LANDLORD_HOME_PLACE,
  LANDLORD_HOME_SPOTS,
  LANDLORD_ROUTINE,
  WORKERS,
  WORKPLACES,
  type HourWindow,
  type LandlordVisitReason,
  type WorkerDef,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';
import { atWorkState, weekdayOf } from '../atwork/rota.js';
import type { LandlordState } from '../journey/eviction.js';

/** What the flat shows him. */
export interface FlatFacts {
  /** Nought to a hundred, a hundred spotless. */
  readonly cleanliness: number;
}

export type LandlordWhereabouts =
  | { readonly at: 'home'; readonly place: string; readonly spot: string }
  | { readonly at: 'office'; readonly place: string; readonly spot: string }
  | { readonly at: 'door'; readonly reason: LandlordVisitReason }
  /** Between places: drawn nowhere. */
  | { readonly at: 'away' };

const { home, dayOff, visits, rentRound, precedence } = LANDLORD_ROUTINE;

function landlordWorker(): WorkerDef | undefined {
  return WORKERS.find((worker) => worker.castId === 'landlord');
}

function within(window: HourWindow, hour: number): boolean {
  return hour >= window.from && hour < window.to;
}

/** The reasons he has to be at the door at this moment, unranked. */
function reasonsAt(
  clock: SimClock,
  landlord: LandlordState,
  flat: FlatFacts,
  onRentRound: boolean,
): ReadonlySet<LandlordVisitReason> {
  const hour = clock.minuteOfDay / 60;
  const reasons = new Set<LandlordVisitReason>();
  if (onRentRound) reasons.add('rent');
  if (landlord.servedDay > 0 && landlord.servedDay === clock.day && within(visits.notice, hour)) {
    reasons.add('notice');
  }
  const { inspection, complaint } = visits;
  if (
    clock.day >= inspection.firstDay &&
    (clock.day - inspection.firstDay) % inspection.everyDays === 0 &&
    within(inspection, hour)
  ) {
    reasons.add('inspection');
  }
  if (
    weekdayOf(clock.day) === complaint.weekday &&
    flat.cleanliness < complaint.cleanlinessBelow &&
    within(complaint, hour)
  ) {
    reasons.add('complaint');
  }
  return reasons;
}

/** The staff spot a workplace post stands him at, by the post's anchor. */
function postSpot(workplaceId: string, postId: string): string | undefined {
  const post = WORKPLACES.find((place) => place.id === workplaceId)?.posts.find(
    (entry) => entry.id === postId,
  );
  return post?.anchor.kind === 'staff-spot' ? post.anchor.objectId : undefined;
}

/** Where he is at home, by the hour and whether today had any work. */
function homeSpot(hour: number, workedToday: boolean): string {
  if (hour < home.wakes || hour >= home.bed) return LANDLORD_HOME_SPOTS.bedroom;
  if (hour < home.breakfastUntil) return LANDLORD_HOME_SPOTS.kitchen;
  const atLedger = workedToday ? hour < home.ledgerUntil : within(dayOff, hour);
  return atLedger ? LANDLORD_HOME_SPOTS.ledger : LANDLORD_HOME_SPOTS.kitchen;
}

/**
 * Where the Landlord is on this clock. The most serious reason to be at the
 * door wins; then the rota; then home.
 */
export function landlordWhereabouts(
  clock: SimClock,
  landlord: LandlordState,
  flat: FlatFacts,
): LandlordWhereabouts {
  const worker = landlordWorker();
  const work = worker === undefined ? { kind: 'off' as const } : atWorkState(worker, clock);
  const onRentRound =
    work.kind === 'on-post' &&
    work.workplaceId === rentRound.workplaceId &&
    work.postId === rentRound.postId;
  const reasons = reasonsAt(clock, landlord, flat, onRentRound);
  const reason = precedence.find((candidate) => reasons.has(candidate));
  if (reason !== undefined) return { at: 'door', reason };

  if (work.kind === 'on-post' || work.kind === 'on-break') {
    const spot = postSpot(work.workplaceId, work.postId);
    return spot === undefined ? { at: 'away' } : { at: 'office', place: KEYHOLE_PLACE, spot };
  }
  if (work.kind === 'commute') return { at: 'away' };

  const hour = clock.minuteOfDay / 60;
  const weekday = weekdayOf(clock.day);
  const workedToday =
    worker?.rota.some(
      (shift) => shift.side !== true && (shift.days as readonly number[]).includes(weekday),
    ) ?? false;
  return { at: 'home', place: LANDLORD_HOME_PLACE, spot: homeSpot(hour, workedToday) };
}
