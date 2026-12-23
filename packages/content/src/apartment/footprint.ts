/**
 * Which things a raccoon walks round, and which it walks over.
 *
 * The founder, 14 December: the player walked through the wardrobe "like a
 * spirit". `docs/QUALITY-BAR.md` answers it: every furniture piece has a
 * collider footprint. Most of the data already said `solid: true` for the
 * big pieces, but the venues and the Mend built their furniture with
 * `solid: false` by default, so a café table, an armchair, a drip stand or
 * a potted plant on the floor was something you could stand inside.
 *
 * This is the one rule, so a new interior cannot forget it: anything of a
 * furniture kind that stands on the floor is solid whatever its entry says.
 * Things on a shelf or a wall, things lying flat (a rug, a mat, slippers),
 * and things a raccoon is meant to walk across or onto (a stage, a doorway)
 * are not furniture here and keep their own flag.
 */

import type { InteriorObjectDef, ObjectKind } from './types.js';

/** Where a raccoon is meant to stand: every object's interaction point. */
type StandSpot = { readonly x: number; readonly z: number };

/** Kinds that stand on the floor and must be walked round. */
export const FLOOR_FURNITURE: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'armchair',
  'bar-stool',
  'basket',
  'beanbag',
  'bin-bag',
  'cafe-table',
  'chair',
  'coffee-table',
  'drip-stand',
  'drying-rack',
  'exam-stool',
  'floor-lamp',
  'gel-stand',
  'lamp',
  'lounger',
  'luggage-trolley',
  'mirror',
  'plant',
  'queue-belt',
  'rope-barrier',
  'stool',
  'suitcase',
  'ward-curtain',
]);

/** Above this, a thing is on a shelf, a counter or a wall, not on the floor. */
const ON_THE_FLOOR = 0.05;

/** Under this he steps over it: a laundry basket, a pile of post. Metres. */
export const STEP_OVER_M = 0.35;

/**
 * Whether this object blocks a raccoon walking: its own flag, or the
 * furniture rule.
 *
 * One exception, and it is a layout rather than a loophole: a piece that
 * stands on somebody's interaction point — the chair tucked under a desk the
 * raccoon sits at, the stool on the balcony, the rack beside the washer —
 * is where a raccoon is meant to be, so it keeps its own flag. `spots` are
 * the interior's interaction points; `reach` is the body's radius.
 */
export function blocksWalking(
  object: InteriorObjectDef,
  spots: readonly StandSpot[] = [],
  reach = 0,
): boolean {
  if (object.solid) return true;
  if (!FLOOR_FURNITURE.has(object.kind) || (object.elevation ?? 0) >= ON_THE_FLOOR) return false;
  if (object.kind === 'basket' && object.height < STEP_OVER_M) return false;
  const turned = Math.round(object.rotation / 90) % 2 !== 0;
  const halfX = (turned ? object.depth : object.width) / 2 + reach;
  const halfZ = (turned ? object.width : object.depth) / 2 + reach;
  return !spots.some(
    (spot) => Math.abs(spot.x - object.x) < halfX && Math.abs(spot.z - object.z) < halfZ,
  );
}

/** Every interaction point in a set of objects. */
export function standSpots(objects: readonly InteriorObjectDef[]): StandSpot[] {
  return objects.flatMap((o) => (o.interactAt === undefined ? [] : [o.interactAt]));
}

/** A post under something held overhead: where it stands and half its width, metres. */
interface Post {
  readonly x: number;
  readonly z: number;
  readonly halfM: number;
}

/**
 * The posts of the things a raccoon walks under: a parasol's pole and stone
 * base, a pergola's two front posts (its back rests on the wall). The rest
 * of the piece is over his head.
 */
export function overheadPosts(object: InteriorObjectDef): readonly Post[] {
  const { kind, x, z, width, depth, rotation } = object;
  if (kind === 'parasol') return [{ x, z, halfM: 0.2 }];
  if (kind !== 'pergola') return [];
  const turn = (rotation * Math.PI) / 180;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const forward = depth / 2 - 0.1;
  return [-1, 1].map((side) => {
    const across = (side * (width - 0.16)) / 2;
    return {
      x: x + across * cos + forward * sin,
      z: z - across * sin + forward * cos,
      halfM: 0.08,
    };
  });
}
