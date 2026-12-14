/**
 * Where the streetlights stand, worked out from the road layout.
 *
 * A column on the footway just behind the kerb, every `spacing` metres, its
 * arm reaching over the carriageway. Main and shopping streets are lit from
 * both kerbs; homes from one, the side swapping every other lamp so the
 * pools fall in a zigzag, as they do on a real residential street. A lamp
 * never stands on a crossing or in a junction mouth. Pure: tested on its own.
 */

import { STREETLIGHT, type RoadClassId } from '@roomate/content';
import { add, p2, resample, rightOf, scale, type P2 } from './geometry2d.ts';
import type { RoadLayout } from './layout.ts';

export interface StreetlightSpot {
  readonly id: string;
  readonly classId: RoadClassId;
  /** The column's foot, on the footway. */
  readonly foot: P2;
  /** Unit vector from the column towards the road. */
  readonly toRoad: P2;
  readonly height: number;
  readonly reach: number;
  /** Where the lantern hangs: over the road, at the column's height. */
  readonly lamp: { readonly x: number; readonly y: number; readonly z: number };
}

export function streetlightSpots(layout: RoadLayout): readonly StreetlightSpot[] {
  const out: StreetlightSpot[] = [];
  for (const seg of layout.segments) {
    const spec = STREETLIGHT[seg.cls.id];
    const clearEnd = 3;
    const first = spec.spacing / 2;
    let index = 0;
    for (let s = first; s < seg.length - clearEnd; s += spec.spacing, index += 1) {
      if (s < clearEnd) continue;
      const onCrossing = seg.crossings.some((c) => s > c.from - 2 && s < c.to + 2);
      if (onCrossing) continue;
      const { points, dirs } = resample(seg.centre, s, s + 0.01, 1);
      const at = points[0] ?? p2(0, 0);
      const right = rightOf(dirs[0] ?? p2(1, 0));
      const sides: (1 | -1)[] = spec.bothSides ? [-1, 1] : [index % 2 === 0 ? 1 : -1];
      for (const side of sides) {
        const off = seg.halfWidth + STREETLIGHT.setBack + seg.cls.verge;
        const foot = add(at, scale(right, side * off));
        const toRoad = scale(right, -side);
        const head = add(foot, scale(toRoad, spec.reach + seg.cls.verge));
        out.push({
          id: `${seg.id}-lamp-${index}-${side > 0 ? 'r' : 'l'}`,
          classId: seg.cls.id,
          foot,
          toRoad,
          height: spec.height,
          reach: spec.reach + seg.cls.verge,
          lamp: { x: head.x, y: spec.height - 0.15, z: head.z },
        });
      }
    }
  }
  return out;
}
