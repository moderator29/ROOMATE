/**
 * Which pins and names stand on the map, worked out when it comes to rest.
 *
 * The city view names its districts. The district view adds the places worth
 * crossing town for, and the street view adds the rest, stops included. A pin
 * that would land on another joins it as a count; a name that would cover
 * something is left off until there is room. Pure, so it is tested.
 */

import { landmarkAt, landmarkBox, landmarksShown } from './draw/landmarks/anchors.ts';
import type { CityPoint, DestinationRecord } from '@roomate/sim';
import type { CityDrawing, DrawnDistrict } from './draw/types.ts';
import {
  projectorOf,
  toGround,
  toScreen,
  type MapFrame,
  type MapView,
  type ScreenPoint,
} from './draw/projection.ts';
import { inRing } from './draw/shapes.ts';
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
/** How finely a name looks for room round its district, and how far to each side, in pixels. */
const SEARCH = { x: 18, y: 14, reach: 108, wideReach: 216 } as const;
/** A name keeps this far off the side of the screen, in pixels. */
const MARGIN = 4;
/** Under its landmark a name may slide aside or drop a line, to leave the next one's face clear. */
const UNDER = { aside: [0, -10, 10, -20, 20, -30, 30, -40, 40], drop: [0, 14] } as const;
/** The corner the round keys stand in, in pixels: nothing is written under them. */
const KEYS = { width: 116, height: 66 } as const;
/** From this width the zoom keys stand among them, one above the other. */
const WIDE_KEYS = { from: 600, tall: 600, width: 172, height: 126 } as const;

/** The share of `a` that lies on `b`. */
const covered = (a: Box, b: Box): number =>
  (Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) *
    Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))) /
  ((a.x1 - a.x0) * (a.y1 - a.y0));
/** A name may brush a landmark's edge, and no more. */
const MOST_COVERED = 0.3;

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
 * another, where it covers the fewest roofs. One with no room at all is left
 * off until the map comes closer.
 */
export function areaNames(
  drawing: Pick<CityDrawing, 'districts' | 'solids' | 'areas'>,
  view: MapView,
  frame: MapFrame,
  you: CityPoint,
): readonly AreaName[] {
  const p = projectorOf(view, frame);
  const { districts } = drawing;
  /* A name stays by its district, and there goes where it covers the fewest roofs. */
  const roofs = drawing.solids
    /* What the mist covers may be written over. */
    .filter((solid) => solid.state !== 'planned')
    .map((solid) => toScreen(p, solid))
    .filter((at) => onScreen(at, frame));
  const under = (box: Box): number =>
    roofs.filter((at) => at.x > box.x0 && at.x < box.x1 && at.y > box.y0 && at.y < box.y1).length;
  /* Glasswharf written across the Waterfront's beach names the beach. */
  const astray = (id: string, at: CityPoint): boolean =>
    drawing.areas.some(
      (area) => area.district !== null && area.district !== id && inRing(area.ring, at.x, at.z),
    );
  const stands: readonly Box[] = landmarksShown(districts, view.scale, frame).map((district) => {
    return landmarkBox(toScreen(p, landmarkAt(district)), view.scale, district.id);
  });
  const pin = toScreen(p, you);
  const wide = frame.width >= WIDE_KEYS.from && frame.height >= WIDE_KEYS.tall;
  const keys = wide ? WIDE_KEYS : KEYS;
  /* Beside a side sheet the keys stand at the foot of the screen itself. */
  const foot = frame.left > 0 ? 0 : frame.bottom;
  const reach = wide ? SEARCH.wideReach : SEARCH.reach;
  const taken: Box[] = [
    { x0: pin.x - 22, x1: pin.x + 22, y0: pin.y - 50, y1: pin.y },
    {
      x0: frame.width - frame.right - keys.width,
      x1: frame.width,
      y0: frame.height - foot - keys.height,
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
        /* Its landmark is what the eye finds, so its name stands right under it. */
        const mark = toScreen(p, landmarkAt(district));
        const below = { x: mark.x, y: mark.y + 15 };
        /* Everywhere over and round it; what each spot costs decides. */
        /* And where something stands in the way there, right over it. */
        const ownStand = landmarkBox(mark, view.scale, district.id);
        const over = { x: mark.x, y: ownStand.y0 - 14 };
        const byIt: readonly ScreenPoint[] = [
          ...UNDER.drop.flatMap((drop) =>
            UNDER.aside.map((aside) => ({ x: below.x + aside, y: below.y + drop })),
          ),
          over,
        ];
        const spots: ScreenPoint[] = [...byIt];
        for (let y = Math.min(head.y, centre.y) - 24; y <= foot.y + 24; y += SEARCH.y)
          for (let aside = -reach; aside <= reach; aside += SEARCH.x)
            spots.push({ x: centre.x + aside, y });
        const low = frame.left + half + MARGIN;
        const high = frame.width - frame.right - half - MARGIN;
        const open = spots.flatMap((spot) => {
          if (!onScreen(spot, frame)) return [];
          /* A name that would run off the side is pulled in beside its district. */
          const on = { x: Math.max(low, Math.min(high, spot.x)), y: spot.y };
          const box: Box = { x0: on.x - half, x1: on.x + half, y0: on.y - 12, y1: on.y + 12 };
          if (box.y0 < MARGIN || box.y1 > frame.height - frame.bottom + MARGIN) return [];
          if (taken.some((other) => overlaps(other, box))) return [];
          /* Never on a neighbour: a name belongs to the district it is nearest. */
          const at = toGround(p, on);
          const own = byIt.includes(spot);
          if (!own && districts.some((other) => other !== district && closer(other, district, at)))
            return [];
          return [
            {
              box,
              at,
              cost:
                under(box) * 0.4 +
                (own ? 0 : gapTo(district, at) / 7) +
                (!own && astray(district.id, at) ? 9 : 0) +
                (stands.some((other) => overlaps(other, box)) ? 26 : 0) +
                covered(box, ownStand) * 40 +
                (spot === over ? 28 : own && spot !== byIt[0] ? 9 : 0) +
                Math.hypot(on.x - below.x, on.y - below.y) / 7,
            },
          ];
        });
        const won = open.sort((a, b) => a.cost - b.cost)[0];
        if (won === undefined) return [];
        /* No clear spot: a shut district's name waits for the next zoom, an open one's never does. */
        const { box: own } = won;
        if (district.state !== 'open' && stands.some((other) => covered(own, other) > MOST_COVERED))
          return [];
        taken.push(won.box);
        return [{ district, at: won.at }];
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

/**
 * Whether a point reads as `other`'s rather than `own`'s. By the edge of the
 * plot; where two plots share ground, as Glasswharf and The Waterfront do, by
 * the nearer middle.
 */
function closer(other: DrawnDistrict, own: DrawnDistrict, at: CityPoint): boolean {
  const share =
    Math.abs(other.centre.x - own.centre.x) < (other.size.width + own.size.width) / 2 &&
    Math.abs(other.centre.z - own.centre.z) < (other.size.depth + own.size.depth) / 2;
  if (!share) return gapTo(other, at) < gapTo(own, at);
  const far = ({ centre }: DrawnDistrict): number => Math.hypot(centre.x - at.x, centre.z - at.z);
  return far(other) < far(own);
}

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
