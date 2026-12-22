/**
 * The ways to a destination, worked out from the real network, and the only
 * place the map's journey numbers come from.
 *
 * - **Walk**: the same street route, metres and minutes the place panel and
 *   the list show (`streets.ts`), so the confirm step and the panel can never
 *   disagree. Only where one real street joins both ends; elsewhere there is
 *   no walk to offer and the map says nothing of one.
 * - **Taxi**: the Flag, the one taxi fare in the game (`,`, quoted by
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

import {
  CLOCK,
  HAIL_FARE,
  HOME_UNIT,
  WAY_CHOICE,
  clockLabel,
  t,
  tailwayLine,
  type TailwayLine,
} from '@roomate/content';
import {
  minutesAtSpeed,
  straightMetres,
  planJourneys,
  tailwayPoseAlong,
  tailwayTrack,
  quoteFlag,
  type CityPoint,
  type DestinationRecord,
  type DistanceBasis,
  type JourneyOption,
  type TransitRefusal,
} from '@roomate/sim';
import { CITY_WITHIN } from './cityView.ts';
import { distanceLabel } from './format.ts';
import { REGISTRY, WALK_KPH } from './registry.ts';
import { roadLine, walkBetween } from './streets.ts';

/**
 * `walk` follows real streets. `nextdoor` is a few steps where no street is laid,
 * across a forecourt or up the inside, and has no line either. `longwalk`: it is the free way back to
 * the flat, a journey that costs time and draws no line to follow.
 */
export type WayKind = 'walk' | 'nextdoor' | 'longwalk' | 'taxi' | JourneyOption['mode'];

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
  /** The way as a line in city metres, for the map to draw and follow. */
  readonly route: readonly CityPoint[];
}

/** Real seconds per sim minute, from the one clock. */
const REAL_SECONDS_PER_SIM_MINUTE = CLOCK.secondsPerSimHour / 60;

/** Said with the hour the fare table itself starts the first car. */
const NO_TAXIS = t('nav.taxi.hours', { time: clockLabel(HAIL_FARE.servesFromMinute) });

const TAXI_REFUSAL: Readonly<Record<TransitRefusal, string>> = {
  near: t('nav.taxi.near'),
  hours: NO_TAXIS,
  here: t('nav.taxi.here'),
  short: t('nav.taxi.near'),
  loopHours: NO_TAXIS,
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

/** Metres between samples when a ride is drawn along its track. */
const TRACK_STEP_M = 25;

/** The track between two stops of a line, as points, in the direction ridden. */
function trackBetween(line: TailwayLine, fromStop: string, toStop: string): readonly CityPoint[] {
  const track = tailwayTrack(line);
  const a = track.stopDistances[line.stops.indexOf(fromStop)];
  const b = track.stopDistances[line.stops.indexOf(toStop)];
  if (a === undefined || b === undefined) return [];
  const spans: (readonly [number, number])[] =
    line.ring && b < a
      ? [
          [a, track.length],
          [0, b],
        ]
      : [[a, b]];
  const points: CityPoint[] = [];
  for (const [start, end] of spans) {
    const steps = Math.max(1, Math.ceil(Math.abs(end - start) / TRACK_STEP_M));
    for (let k = 0; k <= steps; k += 1) {
      const pose = tailwayPoseAlong(track, start + ((end - start) * k) / steps);
      points.push({ x: pose.x, z: pose.z });
    }
  }
  return points;
}

/** A planned journey as one line: its walks, and its rides along their tracks. */
function routeOf(option: JourneyOption): readonly CityPoint[] {
  return option.legs.flatMap((leg) => {
    if (leg.kind === 'walk') return roadLine(leg.from, leg.to);
    const line = tailwayLine(leg.lineId);
    return line === undefined ? [] : trackBetween(line, leg.fromStop, leg.toStop);
  });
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
  const route = walkBetween(from, record.door ?? record.point);
  return {
    metres: route.metres,
    minutes: minutesAtSpeed(route.metres, WALK_KPH),
    points: route.points,
    basis: route.basis,
  };
}

/** As far as two doors of one place without a street may be and still be a short walk. */
const SHORT_WALK_M = 120;

/** The district a player is standing in: that of the open place nearest to them. */
function districtAt(from: CityPoint): string | null {
  const near = (record: DestinationRecord): number =>
    straightMetres(from, record.door ?? record.point);
  return (
    REGISTRY.records
      .filter((record) => record.stage === 'open')
      .reduce<DestinationRecord | null>(
        (best, record) => (best === null || near(record) < near(best) ? record : best),
        null,
      )?.district ?? null
  );
}

/** On this side of the water: nobody walks home from another city. */
const inCity = (at: CityPoint): boolean =>
  at.x >= CITY_WITHIN.minX &&
  at.x <= CITY_WITHIN.maxX &&
  at.z >= CITY_WITHIN.minZ &&
  at.z <= CITY_WITHIN.maxZ;

/** The walk along the avenues, timed by their length. Its line is not one to follow. */
function longWalk(from: CityPoint, home: DestinationRecord): Way {
  const line = roadLine(from, home.door ?? home.point);
  const metres = line.slice(1).reduce((sum, at, k) => sum + straightMetres(line[k] ?? at, at), 0);
  return {
    id: 'longwalk',
    kind: 'longwalk',
    label: t('nav.reach.longwalk'),
    detail: t('nav.way.longwalk', { distance: distanceLabel(metres, 'straight') }),
    minutes: minutesAtSpeed(metres, WALK_KPH),
    fareMinor: 0,
    metres,
    available: true,
    reason: null,
    recommended: false,
    route: [],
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

  if (record.reachedBy.includes('walk') && walk.basis === 'street') {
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
      route: walk.points,
    });
  }

  /* One close or one forecourt, and no street laid between: he can walk that. */
  if (
    record.reachedBy.includes('walk') &&
    walk.basis !== 'street' &&
    walk.metres < SHORT_WALK_M &&
    districtAt(from) === record.district
  )
    ways.push({
      id: 'nextdoor',
      kind: 'nextdoor',
      label: t('nav.reach.walk'),
      detail: t('nav.way.nextdoor'),
      minutes: Math.max(1, walk.minutes),
      fareMinor: 0,
      metres: walk.metres,
      available: true,
      reason: null,
      recommended: false,
      route: [],
    });

  if (record.reachedBy.includes('taxi')) {
    const drawn = roadLine(from, record.door ?? record.point);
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
        route: drawn,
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
        route: drawn,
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
          route: routeOf(option),
        });
      });
  }

  /* Nobody is stranded: with no street home there is still the long walk, free. */
  if (record.id === HOME_UNIT && walk.basis !== 'street' && inCity(from))
    ways.push(longWalk(from, record));

  const paid = ways.filter((way) => way.available && way.kind !== 'longwalk');
  const usable = paid.length > 0 ? paid : ways.filter((way) => way.available);
  const quickest = usable.reduce<Way | null>(
    (best, way) => (best === null || way.minutes < best.minutes ? way : best),
    null,
  );
  /* Walking is the practical choice unless something is much quicker, or the walk is long. */
  const walking = usable.find((way) => way.kind === 'walk' || way.kind === 'nextdoor');
  const pick =
    walking !== undefined &&
    quickest !== null &&
    (walking === quickest ||
      (walking.minutes <= quickest.minutes * WAY_CHOICE.walkSlack + WAY_CHOICE.walkGraceMinutes &&
        walking.minutes <= WAY_CHOICE.walkMostMinutes))
      ? walking
      : quickest;
  return ways
    .map((way) => (way === pick ? { ...way, recommended: true } : way))
    .sort(
      (a, b) =>
        Number(b.available) - Number(a.available) ||
        Number(a.kind === 'longwalk') - Number(b.kind === 'longwalk') ||
        a.minutes - b.minutes,
    );
}

/** The point a fraction of the way along a line, by length: where a traveller is. */
export function pointAlong(points: readonly CityPoint[], fraction: number): CityPoint | null {
  const first = points[0];
  if (first === undefined) return null;
  let total = 0;
  for (let k = 1; k < points.length; k += 1) {
    const a = points[k - 1];
    const b = points[k];
    if (a !== undefined && b !== undefined) total += Math.hypot(b.x - a.x, b.z - a.z);
  }
  let left = Math.min(1, Math.max(0, fraction)) * total;
  for (let k = 1; k < points.length; k += 1) {
    const a = points[k - 1];
    const b = points[k];
    if (a === undefined || b === undefined) continue;
    const span = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= span) {
      const t = span === 0 ? 0 : left / span;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
    }
    left -= span;
  }
  return points[points.length - 1] ?? first;
}
