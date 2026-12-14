/**
 * Where the waiting visitors in a place end up: a seat if there is one,
 * standing only if there is not, and never in a clump.
 *
 * IDEAS.md R-22's two rules, for every venue at once:
 *
 * 1. **A seat before standing.** A visitor tries the objects they would sit
 *    on, in order. First they look for a seat with nobody sat right beside it,
 *    the way strangers leave a gap; then for any free seat at all.
 * 2. **A density cap.** With every seat full they stand at their spot, but
 *    not where `PEOPLE_PLACEMENT.indoor.maxNear` people already stand within its
 *    radius, nor closer than `minGap` to anyone. A crowded spot is moved a
 *    little way round; a spot with no room nearby means they wait elsewhere
 *    and are not drawn at all.
 *
 * Both rules live in `packages/sim/src/ai/place/placement.ts` and are shared
 * with the street crowd's posts, so a pavement terrace and a waiting room
 * follow one rule; this file is the adapter that knows about interiors.
 *
 * Pure and deterministic: the same place gives the same crowd every time.
 */

import {
  PEOPLE_PLACEMENT,
  CROWD_STAND_INS,
  type CharacterId,
  type InteriorObjectDef,
  type PlaceCrowdDef,
  type RestAnchor,
  type VisitorDef,
} from '@roomate/content';
import { seatFirst, standAt } from '@roomate/sim';

export type Placement =
  | {
      readonly kind: 'seat';
      readonly visitor: VisitorDef;
      readonly objectId: string;
      readonly seat: number;
      readonly anchor: RestAnchor;
    }
  | {
      readonly kind: 'stand';
      readonly visitor: VisitorDef;
      readonly x: number;
      readonly z: number;
      /** Degrees, 0 is +Z. */
      readonly facing: number;
    };

/** How far a standing spot may be moved round to find room, in metres. */
const NUDGES = [0.8, 1.4] as const;
/** A standing visitor keeps this clear of the edge of any furniture. */
const FURNITURE_MARGIN = 0.25;

interface Point {
  readonly x: number;
  readonly z: number;
}


/** Whether a point is inside an object's footprint, turned with it, grown by `margin`. */
export function insideObject(
  object: InteriorObjectDef,
  x: number,
  z: number,
  margin: number,
): boolean {
  const angle = (object.rotation * Math.PI) / 180;
  const dx = x - object.x;
  const dz = z - object.z;
  const lx = dx * Math.cos(angle) - dz * Math.sin(angle);
  const lz = dx * Math.sin(angle) + dz * Math.cos(angle);
  return Math.abs(lx) <= object.width / 2 + margin && Math.abs(lz) <= object.depth / 2 + margin;
}

function seatFor(
  visitor: VisitorDef,
  objects: ReadonlyMap<string, InteriorObjectDef>,
  taken: ReadonlySet<string>,
  sat: readonly Point[],
): { objectId: string; seat: number; anchor: RestAnchor } | null {
  const options = visitor.seats.flatMap((objectId) =>
    (objects.get(objectId)?.restAt ?? []).map((anchor, seat) => ({
      key: `${objectId}#${seat}`,
      x: anchor.x,
      z: anchor.z,
      objectId,
      seat,
      anchor,
    })),
  );
  const chosen = seatFirst(options, taken, sat, PEOPLE_PLACEMENT.indoor);
  return chosen === null
    ? null
    : { objectId: chosen.objectId, seat: chosen.seat, anchor: chosen.anchor };
}

/** Off the floor's edge or inside a piece of furniture: nobody stands there. */
function blockedIn(def: PlaceCrowdDef): (spot: Point) => boolean {
  const { interior } = def;
  return (spot) =>
    spot.x < 0.3 ||
    spot.z < 0.3 ||
    spot.x > interior.width - 0.3 ||
    spot.z > interior.depth - 0.3 ||
    interior.objects.some((o) => o.solid && insideObject(o, spot.x, spot.z, FURNITURE_MARGIN));
}

/** Every waiting visitor's place, in the order they arrived. */
export function placeVisitors(def: PlaceCrowdDef): Placement[] {
  const objects = new Map(def.interior.objects.map((o) => [o.id, o] as const));
  const taken = new Set<string>();
  const sat: Point[] = [];
  const standing: Point[] = [
    ...def.posted.map((p) => ({ x: p.x, z: p.z })),
    ...def.walkers.flatMap((w) =>
      w.stops.filter((s) => s.pause > 0).map((s) => ({ x: s.x, z: s.z })),
    ),
    /* A queue's places are taken even while its customers shuffle along. */
    ...(def.queues ?? []).flatMap((q) => [q.served, ...q.line].map((p) => ({ x: p.x, z: p.z }))),
  ];
  const out: Placement[] = [];
  const blocked = blockedIn(def);

  for (const visitor of def.visitors) {
    const seat = seatFor(visitor, objects, taken, sat);
    if (seat !== null) {
      taken.add(`${seat.objectId}#${seat.seat}`);
      sat.push(seat.anchor);
      out.push({ kind: 'seat', visitor, ...seat });
      continue;
    }
    const stand = visitor.stand;
    if (stand === undefined) continue;
    const tries: Point[] = [
      stand,
      ...NUDGES.flatMap((r) =>
        Array.from({ length: 8 }, (_, i) => ({
          x: stand.x + Math.cos((i * Math.PI) / 4) * r,
          z: stand.z + Math.sin((i * Math.PI) / 4) * r,
        })),
      ),
    ];
    const spot = standAt(tries, standing, PEOPLE_PLACEMENT.indoor, blocked);
    if (spot === undefined) continue;
    standing.push(spot);
    out.push({ kind: 'stand', visitor, x: spot.x, z: spot.z, facing: stand.facing });
  }
  return out;
}

/** The model to draw for a crowd member: never the player's own raccoon. */
export function castFor(model: CharacterId, player: CharacterId): CharacterId {
  if (model !== player) return model;
  return CROWD_STAND_INS.find((id) => id !== player) ?? model;
}
