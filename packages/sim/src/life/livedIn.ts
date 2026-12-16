/**
 * A home dressed by who lives in it, and by how the day has gone (W-10).
 *
 * Content says what a character leaves about (`livedIn/profiles.ts`). This
 * finds somewhere real to put each thing, on the furniture the home has, and
 * decides what is out right now: the washing up comes back some hours after
 * it was done, a tidy home shows the good things, a skint one the red
 * letter.
 *
 * Pure. Where a thing goes is chosen by the seeded generator, so the same
 * home on the same day is dressed the same way for everybody in it.
 */

import {
  LIVED_IN_TUNING,
  MOVEMENT,
  messObjectId,
  messObjects,
  type DressingRoom,
  type DressingWhere,
  type InteriorDef,
  type InteriorObjectDef,
  type LivedInItemDef,
  type LivedInProfile,
  type LivedInRule,
  type ObjectKind,
} from '@roomate/content';
import { nextInt, type RngState } from '../core/rng.js';
import { isWalkable } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';

/** The chores a home shows the lack of. Ids from `interactions.ts`. */
export const WASH_UP = 'sink-wash-up';
export const LAUNDRY = 'laundry-wash';

/** What the dressing reads off the sim. */
export interface LivedInState {
  /** The household's cleanliness, 0 to 100. */
  readonly cleanliness: number;
  /** What is in the jar, in minor units. */
  readonly jarMinor: number;
  readonly hasPet: boolean;
  /** The sim minute it is (`day * 1440 + minuteOfDay`). */
  readonly nowMinute: number;
  /** The sim minute each chore was last done. */
  readonly lastDone: Readonly<Partial<Record<string, number>>>;
}

/** A place a small thing can be put down. */
export interface DressingSlot {
  readonly id: string;
  readonly where: DressingWhere;
  readonly room: string;
  readonly x: number;
  readonly z: number;
  /** Metres from the floor to the surface. Zero on the floor. */
  readonly elevation: number;
}

/** A chore was done: the home is cleaner and the pile is gone. */
export function noteChoreDone(
  state: LivedInState,
  effects: { readonly interactionId: string; readonly cleanlinessDelta: number },
): LivedInState {
  return {
    ...state,
    cleanliness: Math.min(100, Math.max(0, state.cleanliness + effects.cleanlinessDelta)),
    lastDone: { ...state.lastDone, [effects.interactionId]: state.nowMinute },
  };
}

/** Whether a pile is out: back after its hours, or never dealt with in a grubby home. */
function pileOut(
  state: LivedInState,
  chore: string,
  hours: number,
  below: number,
  tidiness: number,
): boolean {
  const last = state.lastDone[chore];
  if (last === undefined) return state.cleanliness + tidiness < below;
  return state.nowMinute - last >= hours * 60;
}

/**
 * The mess a home shows, for this character.
 *
 * The flat's own mess states, judged on the cleanliness this character keeps
 * it at, with the two piles a chore clears put on the chore's own clock: the
 * dishes go the moment somebody washes up, however grubby the rest is.
 */
export function livedInMess(
  profile: LivedInProfile,
  state: LivedInState,
): readonly InteriorObjectDef[] {
  const felt = Math.min(100, Math.max(0, state.cleanliness + profile.tidiness));
  const dishes = pileOut(
    state,
    WASH_UP,
    profile.dishHours,
    LIVED_IN_TUNING.dishesBelow,
    profile.tidiness,
  );
  const laundry = pileOut(
    state,
    LAUNDRY,
    profile.laundryHours,
    LIVED_IN_TUNING.laundryBelow,
    profile.tidiness,
  );
  const piles: Readonly<Record<string, boolean>> = {
    [messObjectId('dishes')]: dishes,
    [messObjectId('laundry')]: laundry,
  };
  /* Everything the worst home shows, so a pile can be out in a clean one. */
  const all = messObjects({ cleanliness: 0 });
  const byNumber = new Set(messObjects({ cleanliness: felt }).map((object) => object.id));
  return all.filter((object) => piles[object.id] ?? byNumber.has(object.id));
}

function ruleHolds(rule: LivedInRule, profile: LivedInProfile, state: LivedInState): boolean {
  const felt = state.cleanliness + profile.tidiness;
  switch (rule.kind) {
    case 'always':
      return true;
    case 'messy':
      return felt < rule.below;
    case 'tidy':
      return felt >= rule.atLeast;
    case 'flush':
      return state.jarMinor >= rule.atLeastMinor;
    case 'skint':
      return state.jarMinor < rule.belowMinor;
    case 'pet':
      return state.hasPet;
  }
}

/** Which furniture gives which kind of slot. A bedroom's low table is a bedside. */
function whereOf(kind: ObjectKind, room: string): DressingWhere | null {
  switch (kind) {
    case 'desk':
      return 'desk';
    case 'bed-cabinet':
    case 'side-table':
      return 'bedside';
    case 'coffee-table':
      return room.startsWith('bedroom') ? 'bedside' : 'table';
    case 'table':
      return 'table';
    case 'sideboard':
    case 'tv-stand':
    case 'bookcase':
      return 'shelf';
    case 'counter':
      return 'counter';
    default:
      return null;
  }
}

/** Things already standing on a surface: a slot beside one is taken. */
const ON_A_SURFACE: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'mug',
  'books',
  'bowl',
  'bottle',
  'laptop',
  'lamp',
  'table-lamp',
  'plant',
  'kettle',
  'tv',
  'cup-tray',
  'desk-fan',
  'sink',
  'cooker',
]);

/** How much of a thing's size is its foot on the surface. */
function footprintShare(kind: ObjectKind): number {
  return kind === 'lamp' || kind === 'table-lamp' ? LIVED_IN_TUNING.lampBase : 1;
}

const round3 = (value: number): number => Math.round(value * 1000) / 1000;

/**
 * Every place in a home a small thing can be put down: along the tops of
 * its tables, desks and sideboards where nothing stands already, and on the
 * floor at the foot of each bed where nobody needs to stand.
 */
export function dressingSlots(interior: InteriorDef): readonly DressingSlot[] {
  const obstacles = buildObstacles(interior);
  const spots = interior.objects.flatMap((o) => (o.interactAt === undefined ? [] : [o.interactAt]));
  const standing = interior.objects.filter((o) => ON_A_SURFACE.has(o.kind));
  const clearOf = (x: number, z: number, top: number, self: string): boolean =>
    !standing.some(
      (o) =>
        o.id !== self &&
        /* On the top, or set into it, as a sink is in a counter. */
        (Math.abs((o.elevation ?? 0) - top) < 0.3 ||
          ((o.elevation ?? 0) < top && (o.elevation ?? 0) + o.height > top)) &&
        Math.hypot(o.x - x, o.z - z) <
          (Math.max(o.width, o.depth) / 2) * footprintShare(o.kind) +
            LIVED_IN_TUNING.slotSpacing / 2,
    );
  const out: DressingSlot[] = [];
  for (const object of interior.objects) {
    const where = whereOf(object.kind, object.room);
    const top = (object.elevation ?? 0) + object.height;
    if (where !== null && top < LIVED_IN_TUNING.highestTop) {
      /*
       * Walk the top end to end and keep every spot clear of what already
       * stands there and of the last spot kept: a desk with a laptop and
       * books on it still has the gaps between them.
       */
      const turned = Math.round(object.rotation / 90) % 2 !== 0;
      const long = Math.max(object.width, object.depth);
      const alongX = object.width >= object.depth !== turned;
      const reach = Math.max(0, long / 2 - LIVED_IN_TUNING.slotInset);
      const steps = Math.floor((2 * reach) / LIVED_IN_TUNING.slotStep + 1e-6);
      const kept: number[] = [];
      for (let step = 0; step <= steps; step += 1) {
        const along = steps === 0 ? 0 : -reach + step * LIVED_IN_TUNING.slotStep;
        if (kept.some((at) => Math.abs(at - along) < LIVED_IN_TUNING.slotSpacing)) continue;
        const x = round3(object.x + (alongX ? along : 0));
        const z = round3(object.z + (alongX ? 0 : along));
        if (!clearOf(x, z, top, object.id)) continue;
        out.push({
          id: `${object.id}:top:${kept.length.toString()}`,
          where,
          room: object.room,
          x,
          z,
          elevation: round3(top),
        });
        kept.push(along);
      }
    }
    if (object.kind === 'bed') {
      const turned = Math.round(object.rotation / 90) % 2 !== 0;
      const halfX = (turned ? object.depth : object.width) / 2;
      const halfZ = (turned ? object.width : object.depth) / 2;
      const corners = [
        { x: object.x - halfX - 0.3, z: object.z + halfZ - 0.3 },
        { x: object.x + halfX + 0.3, z: object.z + halfZ - 0.3 },
        { x: object.x - halfX - 0.3, z: object.z - halfZ + 0.4 },
        { x: object.x + halfX + 0.3, z: object.z - halfZ + 0.4 },
      ];
      corners.forEach((corner, i) => {
        if (!isWalkable(corner.x, corner.z, MOVEMENT.radius * 0.6, obstacles)) return;
        if (
          spots.some((s) => Math.hypot(s.x - corner.x, s.z - corner.z) < LIVED_IN_TUNING.floorClear)
        )
          return;
        out.push({
          id: `${object.id}:floor:${i.toString()}`,
          where: 'floor',
          room: object.room,
          x: round3(corner.x),
          z: round3(corner.z),
          elevation: 0,
        });
      });
    }
    if (object.kind === 'fridge') {
      /*
       * The pet's bowl: on the kitchen floor beside the fridge, out of the
       * walkway. A worktop run can butt up to either side, so the first
       * spot that is clear, and not where somebody stands to use a thing,
       * wins.
       */
      const halfW = object.width / 2;
      const beside = [
        { x: object.x + halfW + 0.3, z: object.z + 0.1 },
        { x: object.x - halfW - 0.3, z: object.z + 0.1 },
        /* Fitted into a run: tucked at the front corner, clear of the door. */
        { x: object.x - halfW - 0.15, z: object.z + object.depth / 2 + 0.7 },
        { x: object.x + halfW + 0.15, z: object.z + object.depth / 2 + 0.7 },
      ].find(
        (at) =>
          isWalkable(at.x, at.z, MOVEMENT.radius * 0.6, obstacles) &&
          !spots.some((s) => Math.hypot(s.x - at.x, s.z - at.z) < LIVED_IN_TUNING.floorClear),
      );
      if (beside !== undefined) {
        out.push({
          id: `${object.id}:floor:0`,
          where: 'floor',
          room: object.room,
          x: round3(beside.x),
          z: round3(beside.z),
          elevation: 0,
        });
      }
    }
  }
  return out;
}

export interface DressHomeInput {
  readonly interior: InteriorDef;
  /** The room that is this character's own. */
  readonly ownRoom: string;
  readonly profile: LivedInProfile;
  readonly state: LivedInState;
  readonly rng: RngState;
}

function roomOf(room: DressingRoom, ownRoom: string): string {
  return room === 'own' ? ownRoom : room;
}

function placed(
  item: LivedInItemDef,
  copy: number,
  slot: DressingSlot,
  turn: number,
): InteriorObjectDef {
  return {
    id: `lived-${item.id}-${copy.toString()}`,
    kind: item.standIn,
    room: slot.room,
    x: slot.x,
    z: slot.z,
    width: item.size[0],
    depth: item.size[1],
    height: item.size[2],
    elevation: slot.elevation,
    rotation: turn,
    solid: false,
  };
}

/**
 * The personal things out in a home right now, each on a real surface.
 *
 * Items are placed in the profile's order, so the thing that says most about
 * a character gets a slot first. One with no free slot left is simply not
 * out: a home is never dressed by stacking things in the air.
 */
export function dressHome(input: DressHomeInput): readonly InteriorObjectDef[] {
  const free = [...dressingSlots(input.interior)];
  let rng = input.rng;
  const out: InteriorObjectDef[] = [];
  for (const item of input.profile.items) {
    if (!ruleHolds(item.when, input.profile, input.state)) continue;
    const room = roomOf(item.room, input.ownRoom);
    for (let copy = 0; copy < (item.copies ?? 1); copy += 1) {
      const fits = free.filter((slot) => slot.where === item.where && slot.room === room);
      if (fits.length === 0) break;
      const pick = nextInt(rng, fits.length);
      const turn = nextInt(pick.state, 24);
      rng = turn.state;
      const slot = fits[pick.value];
      if (slot === undefined) break;
      free.splice(free.indexOf(slot), 1);
      out.push(placed(item, copy, slot, turn.value * 15));
    }
  }
  return out;
}

/** Everything the home shows for this character: the mess and their things. */
export function livedInObjects(input: DressHomeInput): readonly InteriorObjectDef[] {
  return [...livedInMess(input.profile, input.state), ...dressHome(input)];
}
