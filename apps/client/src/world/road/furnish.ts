/**
 * What stands on the street, decided by rule: the furniture line's open
 * slots filled in a fixed pattern per road class (`STREET_KIT.pattern`), and
 * the pieces that belong to crossings (bollards either side of each dropped
 * kerb, a bin at each crossing) and to stretches (a speed sign at the first
 * open slot of each kerb). Lamps are the line's own (`streetlights.ts`).
 *
 * Nothing is placed by hand and nothing is scattered for density: the
 * founder's "organized neat street". Pure: tested in `furnish.test.ts`.
 */

import { KERB, STREET_KIT, type RoadClassId } from '@roomate/content';
import { add, p2, resample, rightOf, scale, type P2 } from './geometry2d.ts';
import { furnitureSlots, type FurnitureSlot } from './furniture.ts';
import type { RoadLayout } from './layout.ts';

export type StreetPieceKind =
  'tree' | 'bench' | 'bin' | 'hoops' | 'cabinet' | 'hydrant' | 'bollard' | 'sign';

export interface StreetPiece {
  readonly id: string;
  readonly kind: StreetPieceKind;
  readonly at: P2;
  /** Unit vector towards the road: a bench faces away from it, a sign towards the traffic. */
  readonly toRoad: P2;
  /** Along the kerb, in the segment's direction. */
  readonly along: P2;
  readonly classId: RoadClassId;
  /** The segment it belongs to, and how far along it, in metres. */
  readonly segmentId: string;
  readonly alongS: number;
}

function piece(slot: FurnitureSlot, kind: StreetPieceKind, shift = 0): StreetPiece {
  const along = p2(slot.toRoad.z, -slot.toRoad.x);
  return {
    id: `${slot.id}-${kind}`,
    kind,
    at: add(slot.at, scale(along, shift)),
    toRoad: slot.toRoad,
    along,
    classId: slot.classId,
    segmentId: slot.segmentId,
    alongS: slot.along + shift,
  };
}

export function streetPieces(
  layout: RoadLayout,
  doors: readonly P2[] = [],
): readonly StreetPiece[] {
  const out: StreetPiece[] = [];
  const slots = furnitureSlots(layout, doors);
  /* Open slots met so far along each kerb: the pattern walks these. Each
     kerb starts the pattern at its own place, so short stretches across a
     district still get every piece and neighbours do not mirror. */
  const seen = new Map<string, number>();
  const order = new Map(layout.segments.map((seg, i) => [seg.id, i] as const));
  for (const slot of slots) {
    if (slot.kind !== 'open') continue;
    const kerb = `${slot.segmentId}-${slot.side}`;
    const k = seen.get(kerb) ?? 0;
    seen.set(kerb, k + 1);
    if (k === 0) {
      out.push(piece(slot, 'sign'));
      continue;
    }
    const pattern = STREET_KIT.pattern[slot.classId];
    const step = k - 1 + (order.get(slot.segmentId) ?? 0) * 2 + (slot.side === 'right' ? 1 : 0);
    const choice = pattern[step % pattern.length] ?? 'tree';
    if (choice === 'bench') {
      out.push(piece(slot, 'bench'));
      out.push(piece(slot, 'bin', STREET_KIT.binBesideBench));
    } else if (choice === 'utility') {
      out.push(piece(slot, step % 2 === 0 ? 'cabinet' : 'hydrant'));
    } else {
      out.push(piece(slot, choice));
    }
  }

  /* Crossings: a bollard either side of each dropped kerb, and one bin. */
  for (const seg of layout.segments) {
    seg.crossings.forEach((crossing, ci) => {
      for (const side of [-1, 1] as const) {
        for (const at of [
          crossing.from - KERB.dropRamp - STREET_KIT.bollardPastRamp,
          crossing.to + KERB.dropRamp + STREET_KIT.bollardPastRamp,
        ]) {
          const { points, dirs } = resample(seg.centre, at, at + 0.01, 1);
          const centre = points[0] ?? p2(0, 0);
          const dir = dirs[0] ?? p2(1, 0);
          const right = rightOf(dir);
          const toRoad = scale(right, -side);
          out.push({
            id: `${seg.id}-x${ci}-${side}-${at.toFixed(1)}-bollard`,
            kind: 'bollard',
            at: add(
              centre,
              scale(right, side * (seg.halfWidth + KERB.width + STREET_KIT.bollardInM)),
            ),
            toRoad,
            along: dir,
            classId: seg.cls.id,
            segmentId: seg.id,
            alongS: at,
          });
        }
      }
      const binAt = crossing.to + KERB.dropRamp + STREET_KIT.bollardPastRamp + 1.2;
      const { points, dirs } = resample(seg.centre, binAt, binAt + 0.01, 1);
      const right = rightOf(dirs[0] ?? p2(1, 0));
      out.push({
        id: `${seg.id}-x${ci}-bin`,
        kind: 'bin',
        at: add(
          points[0] ?? p2(0, 0),
          scale(right, seg.halfWidth + KERB.width + seg.cls.verge + STREET_KIT.crossingBinInM),
        ),
        toRoad: scale(right, -1),
        along: dirs[0] ?? p2(1, 0),
        classId: seg.cls.id,
        segmentId: seg.id,
        alongS: binAt,
      });
    });
  }
  return out;
}
