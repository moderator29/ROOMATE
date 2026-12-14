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
 *    not where `CROWD_SPACING.maxNear` people already stand within its
 *    radius, nor closer than `minGap` to anyone. A crowded spot is moved a
 *    little way round; a spot with no room nearby means they wait elsewhere
 *    and are not drawn at all.
 *
 * Pure and deterministic: the same place gives the same crowd every time.
 */

import {
  CROWD_SPACING,
  CROWD_STAND_INS,
  type CharacterId,
  type InteriorObjectDef,
  type PlaceCrowdDef,
  type RestAnchor,
  type VisitorDef,
} from '@roomate/content';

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

/** Two strangers leave a seat between them when they can: anchors closer than this are neighbours. */
const NEIGHBOUR = 0.75;
/** How far a standing spot may be moved round to find room, in metres. */
const NUDGES = [0.8, 1.4] as const;
/** A standing visitor keeps this clear of the edge of any furniture. */
const FURNITURE_MARGIN = 0.25;

interface Point {
  readonly x: number;
  readonly z: number;
}

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);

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
  wantGap: boolean,
): { objectId: string; seat: number; anchor: RestAnchor } | null {
  for (const objectId of visitor.seats) {
    const anchors = objects.get(objectId)?.restAt ?? [];
    for (let seat = 0; seat < anchors.length; seat += 1) {
      const anchor = anchors[seat];
      if (anchor === undefined || taken.has(`${objectId}#${seat}`)) continue;
      if (wantGap && sat.some((other) => distance(other, anchor) < NEIGHBOUR)) continue;
      return { objectId, seat, anchor };
    }
  }
  return null;
}

function roomToStand(spot: Point, standing: readonly Point[], def: PlaceCrowdDef): boolean {
  const { interior } = def;
  if (
    spot.x < 0.3 ||
    spot.z < 0.3 ||
    spot.x > interior.width - 0.3 ||
    spot.z > interior.depth - 0.3
  ) {
    return false;
  }
  if (interior.objects.some((o) => o.solid && insideObject(o, spot.x, spot.z, FURNITURE_MARGIN))) {
    return false;
  }
  if (standing.some((other) => distance(other, spot) < CROWD_SPACING.minGap)) return false;
  const near = standing.filter((other) => distance(other, spot) < CROWD_SPACING.radius).length;
  return near < CROWD_SPACING.maxNear;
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

  for (const visitor of def.visitors) {
    const seat =
      seatFor(visitor, objects, taken, sat, true) ?? seatFor(visitor, objects, taken, sat, false);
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
    const spot = tries.find((t) => roomToStand(t, standing, def));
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
