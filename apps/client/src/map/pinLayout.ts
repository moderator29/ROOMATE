/**
 * Which pins and names stand on the map, worked out when it comes to rest.
 *
 * The city view names its districts. The district view adds the places worth
 * crossing town for, and the street view adds the rest, stops included. A pin
 * that would land on another joins it as a count; a name that would cover
 * something is left off until there is room. Pure, so it is tested.
 */

import type { CityPoint, DestinationRecord } from '@roomate/sim';
import type { DrawnDistrict } from './draw/types.ts';
import {
  projectorOf,
  toGround,
  toScreen,
  type MapFrame,
  type MapView,
  type ScreenPoint,
} from './draw/projection.ts';
import type { MapLevelId } from './motion.ts';

export interface PlacePin {
  readonly record: DestinationRecord;
  readonly at: CityPoint;
  readonly named: boolean;
  /** Others standing under it at this distance. */
  readonly more: number;
}

export interface AreaName {
  readonly district: DrawnDistrict;
  readonly at: CityPoint;
}

interface Box {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

const RANK = { landmark: 0, major: 1, local: 2 } as const;
/** Two pins nearer than this, in pixels, share one. */
const PIN_GAP = 34;
const EDGE = 26;
/** A name keeps this far off the side of the screen, in pixels. */
const MARGIN = 4;
/** The corner the round keys stand in, in pixels: nothing is written under them. */
const KEYS = { width: 64, height: 136 } as const;

const overlaps = (a: Box, b: Box): boolean =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** A name's width at 14 px in our face, near enough to keep two apart. */
export const nameWidth = (name: string, letter = 7.7): number => 12 + name.length * letter;

function shownAt(record: DestinationRecord, level: MapLevelId): boolean {
  if (record.kind === 'district' || record.kind === 'city' || record.kind === 'country')
    return false;
  if (level === 'city') return false;
  /* Kerbs and stations come out when Transport is asked for: seven bus stops hide a street. */
  if (record.source === 'stop') return false;
  if (level === 'district') return record.prominence !== 'local';
  return true;
}

export const pinPoint = (record: DestinationRecord): CityPoint => record.door ?? record.point;

const onScreen = (at: ScreenPoint, frame: MapFrame): boolean =>
  at.x > frame.left - EDGE &&
  at.x < frame.width - frame.right + EDGE &&
  at.y > -EDGE &&
  at.y < frame.height + EDGE;

export function placePins(
  records: readonly DestinationRecord[],
  view: MapView,
  frame: MapFrame,
  level: MapLevelId,
  chosen: string | null,
  only: ((record: DestinationRecord) => boolean) | null,
): readonly PlacePin[] {
  const p = projectorOf(view, frame);
  const seen = records
    .filter(
      (record) =>
        record.kind !== 'district' &&
        (record.id === chosen || (only === null ? shownAt(record, level) : only(record))),
    )
    .map((record) => ({ record, at: pinPoint(record) }))
    .map((entry) => ({ ...entry, on: toScreen(p, entry.at) }))
    .filter((entry) => onScreen(entry.on, frame))
    .sort(
      (a, b) =>
        Number(b.record.id === chosen) - Number(a.record.id === chosen) ||
        RANK[a.record.prominence] - RANK[b.record.prominence],
    );
  const pins: { record: DestinationRecord; at: CityPoint; on: ScreenPoint; more: number }[] = [];
  for (const entry of seen) {
    const host = pins.find(
      (pin) => Math.hypot(pin.on.x - entry.on.x, pin.on.y - entry.on.y) < PIN_GAP,
    );
    if (host === undefined) pins.push({ ...entry, more: 0 });
    else host.more += 1;
  }
  const taken: Box[] = pins.map(({ on }) => ({
    x0: on.x - 18,
    x1: on.x + 18,
    y0: on.y - 42,
    y1: on.y + 2,
  }));
  return pins.map(({ record, at, on, more }) => {
    const half = nameWidth(record.name) / 2;
    const name: Box = { x0: on.x - half, x1: on.x + half, y0: on.y + 3, y1: on.y + 21 };
    const named = record.id === chosen || !taken.some((box) => overlaps(box, name));
    if (named) taken.push(name);
    return { record, at, more, named };
  });
}

/**
 * District names, open ones first, each by its own district and never over
 * another: a name with no room under its district is tried over it, across it
 * and to either side before it is left off.
 */
export function areaNames(
  districts: readonly DrawnDistrict[],
  view: MapView,
  frame: MapFrame,
  you: CityPoint,
): readonly AreaName[] {
  const p = projectorOf(view, frame);
  const pin = toScreen(p, you);
  const taken: Box[] = [
    { x0: pin.x - 22, x1: pin.x + 22, y0: pin.y - 50, y1: pin.y },
    {
      x0: frame.width - frame.right - KEYS.width,
      x1: frame.width,
      y0: frame.height - frame.bottom - KEYS.height,
      y1: frame.height,
    },
  ];
  return (
    [...districts]
      /* Open ones first; then the smallest, which has the fewest places to put a name. */
      .sort(
        (a, b) =>
          Number(b.state === 'open') - Number(a.state === 'open') ||
          a.size.width * a.size.depth - b.size.width * b.size.depth,
      )
      .flatMap((district): AreaName[] => {
        const half = nameWidth(district.name, district.state === 'open' ? 8.6 : 7.8) / 2 + 8;
        const foot = toScreen(p, {
          x: district.centre.x,
          z: district.centre.z + district.size.depth / 2 + 10,
        });
        const head = toScreen(p, {
          x: district.centre.x,
          z: district.centre.z - district.size.depth / 2 - 10,
        });
        const centre = toScreen(p, district.centre);
        /* Under it, over it, across it, then a little to either side of each. */
        const spots: readonly ScreenPoint[] = [0, -44, 44, -80, 80].flatMap((aside) =>
          [foot, head, centre, { x: foot.x, y: foot.y + 20 }].map((at) => ({
            x: at.x + aside,
            y: at.y,
          })),
        );
        const low = frame.left + half + MARGIN;
        const high = frame.width - frame.right - half - MARGIN;
        for (const spot of spots) {
          if (!onScreen(spot, frame)) continue;
          /* A name that would run off the side is pulled in beside its district. */
          const on = { x: Math.max(low, Math.min(high, spot.x)), y: spot.y };
          const box: Box = { x0: on.x - half, x1: on.x + half, y0: on.y - 12, y1: on.y + 12 };
          if (taken.some((other) => overlaps(other, box))) continue;
          /* Never on a neighbour: a name belongs to the district it is nearest. */
          const at = toGround(p, on);
          const own = gapTo(district, at);
          if (districts.some((other) => gapTo(other, at) < own && !meet(other, district))) continue;
          taken.push(box);
          return [{ district, at }];
        }
        return [];
      })
  );
}

/** Metres from a point to the edge of a district's plot; 0 inside it. */
function gapTo({ centre, size }: DrawnDistrict, at: CityPoint): number {
  return Math.hypot(
    Math.max(0, Math.abs(at.x - centre.x) - size.width / 2),
    Math.max(0, Math.abs(at.z - centre.z) - size.depth / 2),
  );
}

/** Two plots that share ground, as Glasswharf and The Waterfront do. */
const meet = (a: DrawnDistrict, b: DrawnDistrict): boolean =>
  Math.abs(a.centre.x - b.centre.x) < (a.size.width + b.size.width) / 2 &&
  Math.abs(a.centre.z - b.centre.z) < (a.size.depth + b.size.depth) / 2;

export interface Signpost {
  readonly id: string;
  readonly name: string;
  readonly mark: string;
  /** Which way it lies, radians clockwise from straight up. */
  readonly turn: number;
}

/** Signposts for open places past the edge of the screen: what, and which way. */
export function signposts(
  things: readonly {
    readonly id: string;
    readonly name: string;
    readonly mark: string;
    readonly at: CityPoint;
  }[],
  view: MapView,
  frame: MapFrame,
): readonly Signpost[] {
  const p = projectorOf(view, frame);
  const middle = toScreen(p, { x: view.cx, z: view.cz });
  return things.flatMap(({ id, name, mark, at }): Signpost[] => {
    const on = toScreen(p, at);
    const seen =
      on.x > frame.left &&
      on.x < frame.width - frame.right &&
      on.y > 0 &&
      on.y < frame.height - frame.bottom;
    return seen ? [] : [{ id, name, mark, turn: Math.atan2(on.x - middle.x, middle.y - on.y) }];
  });
}
