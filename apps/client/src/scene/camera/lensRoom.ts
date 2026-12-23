/**
 * A place as the lens meets it: every wall between its doorways, the band
 * over each door, and every piece tall and wide enough to hide him, as boxes
 * (`clearance.ts`). Built once a place; the door leaves are the only boxes
 * that move, and `AutoDoors` moves them (`doorLeaves.ts`).
 */

import {
  CAMERA_FOLLOW,
  INTERIOR_KIT,
  type FollowKind,
  type InteriorObjectDef,
  type WallDef,
} from '@roomate/content';
import { wallRuns, type WallHeights } from '../wallRuns.ts';
import type { RoomSpan } from '../roomFrame.ts';
import { solidBox, type SolidBox } from './clearance.ts';

const DEG = Math.PI / 180;

export interface LensRoom {
  readonly boxes: readonly SolidBox[];
  /** Everything the lens looks past or over, a plant, a chair, a table: it stands behind them and never in them. */
  readonly soft: readonly SolidBox[];
  /** Thin things as tall as he is: a standing fan, a floor lamp. Nothing to stop the lens, and not to stand across him. */
  readonly posts: readonly SolidBox[];
  /** Lamps and fans hung from the ceiling: the lens goes under them. */
  readonly hung: readonly SolidBox[];
  readonly rooms: readonly RoomSpan[];
  /** The ceiling where a room does not name its own; infinite under the sky. */
  readonly ceiling: number;
}

export interface LensPlace {
  readonly walls: readonly WallDef[];
  readonly objects: readonly InteriorObjectDef[];
  readonly rooms: readonly RoomSpan[];
  readonly ceiling?: number | undefined;
  /** The floor from nought, in metres: a place is walled along it whatever its data draws there. */
  readonly floor: { readonly width: number; readonly depth: number };
  /** Under the sky: nothing over his head, and a house front is as tall as a house. */
  readonly openAir?: boolean | undefined;
}

/** A piece whose top is under this is looked over, in metres. */
const LOOKED_OVER = 1.05;
/** And one narrower than this both ways is a post or a plant: he is seen past it. */
const SEEN_BESIDE = 0.5;
/** A frame people walk under (a pergola, a canopy) is wider than this both ways, in metres. */
const WALKED_UNDER = 1.9;
/**
 * A piece no taller than this can be seen over, and would still stand across
 * the lower half of him: it counts this much taller, so the lens comes in
 * front of it. The television did it in the first picture of the flat.
 */
const OVER_A_SHOULDER = 1.6;
const KNEES = 0.45;
/** How tall a house front stands under the sky, for the lens. */
const HOUSE = 6;

/** Small things never move the camera: they are flat on a wall, thin, glass, or people. */
const SMALL: ReadonlySet<InteriorObjectDef['kind']> = new Set<InteriorObjectDef['kind']>([
  'glazing',
  'window',
  'curtains',
  'picture',
  'pinboard',
  'staff',
  'ceiling-light',
  'ceiling-fan',
  'pendant-lamp',
  'plant',
  'lamp',
  'chair',
  'stool',
  'coat-stand',
  'standing-fan',
  /* Its leaf moves; the box in the data does not. */
  'door',
]);

const HUNG: ReadonlySet<InteriorObjectDef['kind']> = new Set<InteriorObjectDef['kind']>([
  'pendant-lamp',
  'ceiling-light',
  'ceiling-fan',
]);

const POSTS: ReadonlySet<InteriorObjectDef['kind']> = new Set<InteriorObjectDef['kind']>([
  'standing-fan',
  'coat-stand',
  'lamp',
  'plant',
]);
const isPost = ({ kind, height, elevation = 0 }: InteriorObjectDef): boolean =>
  POSTS.has(kind) && elevation < 0.1 && height > LOOKED_OVER;

/** Flat on the floor or on a wall, or high overhead, there is nothing to stand in. */
const isSoft = (object: InteriorObjectDef): boolean => {
  const { kind, height, width, depth, elevation = 0 } = object;
  if (kind === 'door' || kind === 'staff' || HUNG.has(kind)) return false;
  /* A pergola: he and the lens walk about under it. */
  if (Math.min(width, depth) > WALKED_UNDER && elevation + height > 2) return false;
  return (
    height > 0.3 && Math.min(width, depth) > 0.12 && elevation < 2 && pieceBox(object) === null
  );
};

function boxOf(object: InteriorObjectDef): SolidBox {
  const base = object.elevation ?? 0;
  return solidBox(
    object.x,
    object.z,
    object.width / 2,
    object.depth / 2,
    object.rotation * DEG,
    base,
    base + object.height,
  );
}

/** A piece the lens may not stand behind, or null for one it looks past. */
export function pieceBox(object: InteriorObjectDef): SolidBox | null {
  const base = object.elevation ?? 0;
  const top = base + object.height;
  if (top <= LOOKED_OVER || SMALL.has(object.kind)) return null;
  if (Math.max(object.width, object.depth) < SEEN_BESIDE) return null;
  if (object.solid === false && Math.min(object.width, object.depth) > WALKED_UNDER && top > 2)
    return null;
  return solidBox(
    object.x,
    object.z,
    object.width / 2,
    object.depth / 2,
    object.rotation * DEG,
    base,
    top + (top < OVER_A_SHOULDER ? KNEES : 0),
  );
}

export function lensRoom(place: LensPlace): LensRoom {
  const usual = place.ceiling ?? INTERIOR_KIT.ceiling;
  const highest = Math.max(usual, ...place.rooms.map((room) => room.ceiling ?? 0));
  const heights: WallHeights = {
    full: highest,
    low: INTERIOR_KIT.halfWall,
    doorHead: INTERIOR_KIT.doorHead,
  };
  const boxes: SolidBox[] = [];
  for (const wall of place.walls) {
    const tall = place.openAir === true && !/hedge|edge|boundary/.test(wall.id);
    for (const run of wallRuns(wall, false, [], heights)) {
      const [base, top] = run.band ?? [0, tall ? HOUSE : run.height];
      const [x, z] = run.centre;
      boxes.push(solidBox(x, z, run.length / 2, run.thickness / 2, run.angle, base, top));
    }
  }
  const { width, depth } = place.floor;
  const t = 0.1;
  boxes.push(
    solidBox(width / 2, -t, width / 2 + t, t, 0, 0, HOUSE),
    solidBox(width / 2, depth + t, width / 2 + t, t, 0, 0, HOUSE),
    solidBox(-t, depth / 2, t, depth / 2 + t, 0, 0, HOUSE),
    solidBox(width + t, depth / 2, t, depth / 2 + t, 0, 0, HOUSE),
  );
  for (const object of place.objects) {
    const box = pieceBox(object);
    if (box !== null) boxes.push(box);
  }
  return {
    boxes,
    soft: place.objects.filter(isSoft).map(boxOf),
    posts: place.objects.filter(isPost).map(boxOf),
    hung: place.objects.filter(({ kind }) => HUNG.has(kind)).map(boxOf),
    rooms: place.rooms,
    ceiling: place.openAir === true ? Number.POSITIVE_INFINITY : usual,
  };
}

/** What kind of place he stands in, by the room's floor and its height. */
export function followKind(rooms: readonly RoomSpan[], x: number, z: number): FollowKind {
  for (const room of rooms) {
    if (x < room.x[0] || x > room.x[1] || z < room.z[0] || z > room.z[1]) continue;
    const area = (room.x[1] - room.x[0]) * (room.z[1] - room.z[0]);
    if (area >= CAMERA_FOLLOW.hallFrom) return 'hall';
    return area <= CAMERA_FOLLOW.smallUpTo ? 'small' : 'room';
  }
  return 'room';
}
