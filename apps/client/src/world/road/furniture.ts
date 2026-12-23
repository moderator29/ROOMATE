/**
 * The furniture line: where everything that stands on a street may stand.
 *
 * One line along each kerb (`FURNITURE_LINE.zoneOffset` behind the kerb face),
 * one slot every `rhythm` metres, at the same distances along both kerbs so
 * the two sides line up across the road. Lamps take every other slot; the
 * rest are open for trees (Lane 28), benches, bins, bollards and cabinets
 * (the furniture group). A slot that falls where something must stay clear
 * (a crossing and its dropped kerbs, a driveway, a door, a junction mouth) is
 * left empty, never nudged, so the rhythm stays even. The footway behind the
 * line is the clear walking line. The founder: "make it organized neat street".
 *
 * Pure: tested in `furniture.test.ts`.
 */

import { FURNITURE_LINE, KERB, type RoadClassId } from '@roomate/content';
import { add, distance, p2, resample, rightOf, scale, type P2 } from './geometry2d.ts';
import type { RoadLayout } from './layout.ts';

export interface FurnitureSlot {
  readonly id: string;
  readonly segmentId: string;
  readonly classId: RoadClassId;
  readonly side: 'left' | 'right';
  /** Metres along the segment, and the slot's place in the rhythm. */
  readonly along: number;
  readonly index: number;
  readonly at: P2;
  /** Unit vector from the slot towards the road. */
  readonly toRoad: P2;
  /** A lamp column, or a slot open for a tree, bench, bin or bollard. */
  readonly kind: 'lamp' | 'open';
}

/** A stretch of a segment's kerb where nothing may stand. */
export interface KeepClear {
  readonly segmentId: string;
  readonly side: 'left' | 'right' | 'both';
  readonly from: number;
  readonly to: number;
  readonly why: 'crossing' | 'driveway' | 'door' | 'junction';
}

/** Every keep-clear zone of a layout, plus doors handed in by the buildings. */
export function keepClearZones(
  layout: RoadLayout,
  doors: readonly P2[] = [],
): readonly KeepClear[] {
  const out: KeepClear[] = [];
  const k = FURNITURE_LINE.keepClear;
  for (const seg of layout.segments) {
    out.push({
      segmentId: seg.id,
      side: 'both',
      from: -Infinity,
      to: k.junctionMouth,
      why: 'junction',
    });
    out.push({
      segmentId: seg.id,
      side: 'both',
      from: seg.length - k.junctionMouth,
      to: Infinity,
      why: 'junction',
    });
    for (const c of seg.crossings) {
      out.push({
        segmentId: seg.id,
        side: 'both',
        from: c.from - KERB.dropRamp - k.crossing,
        to: c.to + KERB.dropRamp + k.crossing,
        why: 'crossing',
      });
    }
    const def = layout.network.segments.find((s) => s.id === seg.id);
    for (const d of def?.driveways ?? []) {
      out.push({
        segmentId: seg.id,
        side: d.side,
        from: d.along - d.width / 2 - KERB.dropRamp - k.driveway,
        to: d.along + d.width / 2 + KERB.dropRamp + k.driveway,
        why: 'driveway',
      });
    }
    /* A door is cleared on whichever kerb it is nearest, where it meets the footway. */
    const edges = seg.centre.flatMap((p, i) =>
      (['left', 'right'] as const).map((side) => {
        const across = (side === 'left' ? -1 : 1) * seg.halfWidth;
        const at = add(p, scale(rightOf(seg.dirs[i] ?? p2(1, 0)), across));
        return { at, side, along: seg.s[i] ?? 0 };
      }),
    );
    for (const door of doors) {
      let best = { along: 0, side: 'left' as 'left' | 'right', d: Infinity };
      for (const { at, side, along } of edges) {
        const d = distance(at, door);
        if (d < best.d) best = { along, side, d };
      }
      const reach = KERB.width + seg.cls.verge + seg.cls.pavement + 4;
      if (best.d < reach) {
        out.push({
          segmentId: seg.id,
          side: best.side,
          from: best.along - k.door,
          to: best.along + k.door,
          why: 'door',
        });
      }
    }
  }
  return out;
}

const blocked = (
  zones: readonly KeepClear[],
  seg: string,
  side: 'left' | 'right',
  at: number,
): boolean =>
  zones.some(
    (z) =>
      z.segmentId === seg && (z.side === 'both' || z.side === side) && at >= z.from && at <= z.to,
  );

/** The slots of each layout, by the doors they were cleared for. */
const known = new WeakMap<RoadLayout, Map<string, readonly FurnitureSlot[]>>();

/**
 * Every slot on the furniture line, lamps marked, keep-clear zones left
 * empty. Worked out once for a street and its doors: the lamps, the benches,
 * the banners and what a raccoon walks into all ask for the same line.
 */
export function furnitureSlots(
  layout: RoadLayout,
  doors: readonly P2[] = [],
): readonly FurnitureSlot[] {
  const mine = known.get(layout) ?? new Map<string, readonly FurnitureSlot[]>();
  known.set(layout, mine);
  const key = doors.map(({ x, z }) => `${String(x)},${String(z)}`).join(' ');
  const slots = mine.get(key) ?? slotsOf(layout, doors);
  mine.set(key, slots);
  return slots;
}

function slotsOf(layout: RoadLayout, doors: readonly P2[]): readonly FurnitureSlot[] {
  const zones = keepClearZones(layout, doors);
  const out: FurnitureSlot[] = [];
  const lampsOnly = new Set(
    layout.network.segments.filter((def) => def.furniture === 'lamps').map((def) => def.id),
  );
  for (const seg of layout.segments) {
    const onlyLamps = lampsOnly.has(seg.id);
    const rhythm = FURNITURE_LINE.rhythm[seg.cls.id];
    const every = FURNITURE_LINE.lampEvery[seg.cls.id];
    const lit = seg.cls.id === 'main' || seg.cls.id === 'commercial' || seg.cls.id === 'market';
    for (const side of ['left', 'right'] as const) {
      const sign = side === 'left' ? -1 : 1;
      /* Lit streets light both kerbs; elsewhere the kerbs take turns. */
      let nextLamp = lit || side === 'right' ? 0 : every;
      const lampStep = lit ? every : every * 2;
      for (let index = 0, at = rhythm / 2; at < seg.length; index += 1, at += rhythm) {
        if (blocked(zones, seg.id, side, at)) continue;
        const { points, dirs } = resample(seg.centre, at, at + 0.01, 1);
        const centre = points[0] ?? p2(0, 0);
        const right = rightOf(dirs[0] ?? p2(1, 0));
        const lamp = index >= nextLamp;
        if (lamp) nextLamp = index + lampStep;
        if (onlyLamps && !lamp) continue;
        out.push({
          id: `${seg.id}-${side}-${index}`,
          segmentId: seg.id,
          classId: seg.cls.id,
          side,
          along: at,
          index,
          at: add(centre, scale(right, sign * (seg.halfWidth + FURNITURE_LINE.zoneOffset))),
          toRoad: scale(right, -sign),
          kind: lamp ? 'lamp' : 'open',
        });
      }
    }
  }
  return out;
}
