/**
 * The ways to a destination, worked out from the real network, and the only
 * place the map's journey numbers come from.
 *
 * - **Walk**: the same street route, metres and minutes the place panel and
 *   the list show (`navigation`'s `walkRoute`), so the confirm step and the
 *   panel can never disagree.
 * - **Taxi**: the Flag, the one taxi fare in the game (`HAIL_FARE`, quoted by
 *   `sim/transit`'s `quoteFlag`, the same as the Kerb), over that same street
 *   distance, with its wait. Refused in words when it is too close or the
 *   hour is wrong.
 * - **Rail, bus and ferry**: whatever Lane 14's `planJourneys` returns, and
 *   nothing it did not (`docs/design/TRAIN.md` §11.3). Its walks to and from
 *   the stations are its own.
 *
 * Nothing here charges anything: the travel store pays the fare through the
 * sim wallet when the player confirms.
 */

import { CLOCK, clockLabel, t, tailwayLine } from '@roomate/content';
import {
  minutesAtSpeed,
  planJourneys,
  quoteFlag,
  walkRoute,
  type CityPoint,
  type DestinationRecord,
  type DistanceBasis,
  type JourneyOption,
  type TransitRefusal,
} from '@roomate/sim';
import { distanceLabel } from './format.ts';
import { STREETS, WALK_KPH } from './registry.ts';

export type WayKind = 'walk' | 'taxi' | JourneyOption['mode'];

export interface Way {
  /** Unique on one confirm screen: `walk`, `taxi`, `ride-0`, ... */
  readonly id: string;
  readonly kind: WayKind;
  readonly label: string;
  /** One line under the label: the line taken, the wait, the stops. */
  readonly detail: string;
  /** Sim minutes door to door, waits included. */
  readonly minutes: number;
  readonly fareMinor: number;
  readonly metres: number;
  /** False when it exists but cannot take this trip now; `reason` says why. */
  readonly available: boolean;
  readonly reason: string | null;
  readonly recommended: boolean;
}

/** Real seconds per sim minute, from the one clock. */
const REAL_SECONDS_PER_SIM_MINUTE = CLOCK.secondsPerSimHour / 60;

const TAXI_REFUSAL: Readonly<Record<TransitRefusal, string>> = {
  near: t('nav.taxi.near'),
  hours: t('nav.taxi.hours'),
  here: t('nav.taxi.here'),
  short: t('nav.taxi.near'),
  loopHours: t('nav.taxi.hours'),
  nowhere: t('nav.taxi.nowhere'),
  none: t('nav.taxi.nowhere'),
};

function rideDetail(option: JourneyOption): string {
  const rides = option.legs.filter((leg) => leg.kind === 'ride');
  const first = rides[0];
  if (first === undefined || first.kind !== 'ride') return '';
  const names = rides
    .map((leg) => (leg.kind === 'ride' ? (tailwayLine(leg.lineId)?.name ?? leg.lineId) : ''))
    .join(', ');
  return t('nav.way.ride', { lines: names, time: clockLabel(first.departs) });
}

/** The street walk from here to a place's door: metres, minutes and the line. */
export function walkTo(
  from: CityPoint,
  record: DestinationRecord,
): {
  readonly metres: number;
  readonly minutes: number;
  readonly points: readonly CityPoint[];
  readonly basis: DistanceBasis;
} {
  const route = walkRoute(STREETS, from, record.door ?? record.point);
  return {
    metres: route.metres,
    minutes: minutesAtSpeed(route.metres, WALK_KPH),
    points: route.points,
    basis: route.basis,
  };
}

/**
 * Every way to the place, quickest first, with the most practical marked.
 *
 * `minute` is the absolute sim minute (day x 1440 + minute of day), which
 * is what the timetable reads; `minuteOfDay` prices the taxi by the hour.
 */
export function waysTo(
  record: DestinationRecord,
  from: CityPoint,
  minute: number,
  minuteOfDay: number,
  balanceMinor: number,
  spentTodayMinor = 0,
): readonly Way[] {
  const ways: Way[] = [];
  const walk = walkTo(from, record);

  if (record.reachedBy.includes('walk')) {
    ways.push({
      id: 'walk',
      kind: 'walk',
      label: t('nav.reach.walk'),
      detail: distanceLabel(walk.metres, walk.basis),
      minutes: walk.minutes,
      fareMinor: 0,
      metres: walk.metres,
      available: true,
      reason: null,
      recommended: false,
    });
  }

  if (record.reachedBy.includes('taxi')) {
    const quoted = quoteFlag(record.id, walk.metres, minuteOfDay);
    if (quoted.ok) {
      const wait = quoted.quote.waitSeconds / REAL_SECONDS_PER_SIM_MINUTE;
      ways.push({
        id: 'taxi',
        kind: 'taxi',
        label: t('nav.reach.taxi'),
        detail: t('nav.way.taxi', { wait: String(Math.max(1, Math.round(wait))) }),
        minutes: wait + quoted.quote.rideMinutes,
        fareMinor: quoted.quote.fareMinor,
        metres: walk.metres,
        available: quoted.quote.fareMinor <= balanceMinor,
        reason: quoted.quote.fareMinor <= balanceMinor ? null : t('travel.refuse.coins'),
        recommended: false,
      });
    } else {
      ways.push({
        id: 'taxi',
        kind: 'taxi',
        label: t('nav.reach.taxi'),
        detail: '',
        minutes: 0,
        fareMinor: 0,
        metres: walk.metres,
        available: false,
        reason: TAXI_REFUSAL[quoted.reason],
        recommended: false,
      });
    }
  }

  if (record.status === 'open') {
    planJourneys(from, record.door ?? record.point, minute, { spentTodayMinor })
      .filter((option) => option.mode !== 'walk')
      .forEach((option, index) => {
        const affordable = option.fareMinor <= balanceMinor;
        ways.push({
          id: `ride-${index}`,
          kind: option.mode,
          label: t(`nav.reach.${option.mode}`),
          detail: rideDetail(option),
          minutes: option.arrives - minute,
          fareMinor: option.fareMinor,
          metres: walk.metres,
          available: affordable,
          reason: affordable ? null : t('travel.refuse.coins'),
          recommended: false,
        });
      });
  }

  const usable = ways.filter((way) => way.available);
  const quickest = usable.reduce<Way | null>(
    (best, way) => (best === null || way.minutes < best.minutes ? way : best),
    null,
  );
  /* Walking is the practical choice unless something is much quicker. */
  const walking = usable.find((way) => way.kind === 'walk');
  const pick =
    walking !== undefined && quickest !== null && walking.minutes <= quickest.minutes * 1.5 + 2
      ? walking
      : quickest;
  return ways
    .map((way) => (way === pick ? { ...way, recommended: true } : way))
    .sort((a, b) => Number(b.available) - Number(a.available) || a.minutes - b.minutes);
}
