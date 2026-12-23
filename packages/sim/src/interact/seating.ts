/**
 * Whose seat a job is done in.
 *
 * Watching the set, working at a table and reading by a lamp are all done
 * sitting down, and none of those things is a seat. Until 23 December each of
 * them sat him on the open floor beside it: 212 of the 357 sitting jobs in the
 * city. The founder: "no one should sit on the ground either on the couch on
 * the dining table". So a sitting job finds a real seat before it starts:
 * the thing's own, or a free one in the same room that makes sense for it, and
 * the seat is claimed like the thing is. With none free the job is done
 * standing. A body is never put in a sitting or a lying pose without one.
 *
 * Pure geometry over the room's own data: the roommates, the player and the
 * server all get the same answer.
 */

import {
  LAPTOP,
  SEATING,
  type AnimHint,
  type InteractionDef,
  type InteractionVerb,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { isFreeFor, seatOf, seatsTaken, type Reservations } from '../ai/reservations.js';
import { findInteraction, interactionsForKind } from './catalogue.js';
import { laptopStand } from './laptop.js';
import {
  atTable,
  restAnchorsFor,
  restCapacity,
  restFrameFor,
  restPoseFor,
  type RestFrame,
} from './rest.js';

/** One place on one piece of furniture. */
export interface SeatRef {
  readonly objectId: string;
  readonly seat: number;
}

/** How a job is going to be done: the pose, and the seat under it. */
export interface Seating {
  readonly anim: AnimHint;
  /** Null for everything done on his feet. */
  readonly on: SeatRef | null;
  /** He would have sat, and every seat that would do is taken. */
  readonly full: boolean;
}

type Room = Pick<InteriorDef, 'objects'>;

const DEG = Math.PI / 180;

/** Whether the thing is itself what the verb sits or lies him on. */
function isItsOwnSeat(object: InteriorObjectDef): boolean {
  return SEATING.itself.includes(object.kind);
}

/**
 * Whether this thing can do this at all. A nap wants something with room to
 * lie down on, and a sit something with a seat; a short sofa has no nap in it.
 */
export function canDo(object: InteriorObjectDef, def: InteractionDef): boolean {
  const pose = restPoseFor(def.anim);
  if (pose === undefined || restAnchorsFor(object, pose).length > 0) return true;
  return pose === 'sit' && !isItsOwnSeat(object);
}

/** Everything that can be done with this one thing, in catalogue order. */
export function interactionsOf(object: InteriorObjectDef): readonly InteractionDef[] {
  return interactionsForKind(object.kind).filter((def) => canDo(object, def));
}

/** The places on a thing nobody else has, for somebody who means to use it this way. */
function openSeats(
  object: InteriorObjectDef,
  anim: AnimHint,
  reservations: Reservations,
  who: string,
): readonly number[] {
  const capacity = restCapacity(object, anim);
  if (!isFreeFor(reservations, object.id, who, capacity)) return [];
  const taken = seatsTaken(reservations, object.id, who);
  const all = Array.from({ length: capacity }, (_, seat) => seat);
  return all.filter((seat) => !taken.includes(seat));
}

/** What the thing stands on, or the thing itself. */
function under(room: Room, thing: InteriorObjectDef): InteriorObjectDef {
  const height = thing.elevation ?? 0;
  if (height < 0.05) return thing;
  const over = (base: InteriorObjectDef): boolean => {
    if (base.id === thing.id || base.room !== thing.room) return false;
    if (Math.abs((base.elevation ?? 0) + base.height - height) > SEATING.standsWithinM)
      return false;
    const [sin, cos] = [Math.sin(base.rotation * DEG), Math.cos(base.rotation * DEG)];
    const [dx, dz] = [thing.x - base.x, thing.z - base.z];
    return (
      Math.abs(dx * cos - dz * sin) <= base.width / 2 &&
      Math.abs(dx * sin + dz * cos) <= base.depth / 2
    );
  };
  return room.objects.find(over) ?? thing;
}

/** Radians between the way he would face and the thing. */
function turnedFrom(frame: RestFrame, thing: InteriorObjectDef): number {
  const towards = Math.atan2(thing.x - frame.head.x, thing.z - frame.head.z);
  return Math.abs(Math.atan2(Math.sin(towards - frame.facing), Math.cos(towards - frame.facing)));
}

/** Whether somebody with his head here sees the front of a screen, not its back. */
export function seesScreen(
  thing: InteriorObjectDef,
  head: { readonly x: number; readonly z: number },
): boolean {
  if (!SEATING.screens.includes(thing.kind)) return true;
  const off = Math.atan2(head.x - thing.x, head.z - thing.z) - thing.rotation * DEG;
  return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) <= SEATING.screenWithinDeg * DEG;
}

/**
 * How good a seat is for this job, least first, or null where it will not do.
 * Pulled up to the very table it is done at comes before anything; then the
 * sofas and armchairs; then whatever else the room has.
 */
function costOf(
  frame: RestFrame,
  seat: InteriorObjectDef,
  thing: InteriorObjectDef,
  base: InteriorObjectDef,
): number | null {
  if (!seesScreen(thing, frame.head)) return null;
  const away = Math.hypot(frame.head.x - thing.x, frame.head.z - thing.z);
  if (atTable(frame, [base]).table !== undefined) return away;
  const lounge = SEATING.lounge.includes(seat.kind);
  const near = away + (lounge ? SEATING.loungeM : SEATING.otherM);
  if (SEATING.watched.includes(thing.kind)) {
    const turned = turnedFrom(frame, thing);
    return turned > SEATING.watchWithinDeg * DEG ? null : near + turned * SEATING.watchTurnM;
  }
  /* A screen comes to the sofa on his lap; it does not follow him to a chair across the room. */
  if (thing.kind === 'laptop' && !lounge) return null;
  return near;
}

/** A seat that would do for a job, and how many its piece takes. */
interface Choice extends SeatRef {
  readonly capacity: number;
}

/**
 * The seats that would do for a job at this thing, the best first, whoever is
 * on them. Where furniture stands is the same until a home is laid out anew,
 * and then its list of objects is a new one, so this is measured once: the
 * action button asks it for everything in reach many times a second.
 */
const choicesIn = new WeakMap<Room['objects'], WeakMap<InteriorObjectDef, readonly Choice[]>>();

function choicesFor(room: Room, thing: InteriorObjectDef): readonly Choice[] {
  const known = choicesIn.get(room.objects) ?? new WeakMap<InteriorObjectDef, readonly Choice[]>();
  choicesIn.set(room.objects, known);
  const before = known.get(thing);
  if (before !== undefined) return before;
  const base = under(room, thing);
  const priced = room.objects
    .filter((object) => object.room === thing.room && SEATING.borrowed.includes(object.kind))
    .flatMap((object) => {
      const capacity = restCapacity(object, 'sit');
      return restAnchorsFor(object, 'sit').flatMap((_, seat) => {
        const frame = restFrameFor(object, 'sit', seat);
        const cost = frame === undefined ? null : costOf(frame, object, thing, base);
        return cost === null ? [] : [{ objectId: object.id, seat, capacity, cost }];
      });
    })
    .sort((a, b) => a.cost - b.cost)
    .map(({ objectId, seat, capacity }) => ({ objectId, seat, capacity }));
  known.set(thing, priced);
  return priced;
}

/** A free seat in the room for a job at a thing with none, the best first. */
function borrowed(
  room: Room,
  thing: InteriorObjectDef,
  reservations: Reservations,
  who: string,
): { readonly on: SeatRef | null; readonly full: boolean } {
  const choices = choicesFor(room, thing);
  const open = choices.filter(
    ({ objectId, seat, capacity }) =>
      isFreeFor(reservations, objectId, who, capacity) &&
      !seatsTaken(reservations, objectId, who).includes(seat),
  );
  /* The one he has claimed already is the one he walked to. */
  const best =
    open.find(({ objectId, seat }) => seatOf(reservations, objectId, who) === seat) ?? open[0];
  return {
    on: best === undefined ? null : { objectId: best.objectId, seat: best.seat },
    full: choices.length > 0 && best === undefined,
  };
}

/**
 * How `who` would do this now, or null when he cannot: the thing is itself
 * the seat and somebody has it, or it was never one.
 */
export function seatingFor(
  room: Room,
  object: InteriorObjectDef,
  def: InteractionDef,
  reservations: Reservations,
  who: string,
): Seating | null {
  const { anim } = def;
  const pose = restPoseFor(anim);
  if (pose === undefined) return { anim, on: null, full: false };
  if (!canDo(object, def)) return null;
  if (restAnchorsFor(object, pose).length > 0) {
    const [seat] = openSeats(object, anim, reservations, who);
    return seat === undefined ? null : { anim, on: { objectId: object.id, seat }, full: false };
  }
  const { on, full } = borrowed(room, object, reservations, who);
  return on === null ? { anim: 'stand-use', on, full } : { anim, on, full };
}

/** What somebody is using, and the seat he has for it. */
export interface InUse {
  readonly targetObjectId: string | null;
  readonly verb: InteractionVerb | null;
  readonly seatOn: string | null;
  readonly seat: number;
}

/** The pose of a body, and the seat under it where there is one. */
export interface Posed {
  readonly anim: AnimHint;
  readonly frame: RestFrame | null;
}

/** Asked of every seated body on every tick, and the same until he gets up. */
const posesIn = new WeakMap<Room['objects'], Map<string, Posed | null>>();

/**
 * The pose somebody using a thing is in, and what is under him. This is the
 * one answer everything that draws or measures a body reads: a sit or a lie
 * comes with its frame, or it is not a sit or a lie.
 */
export function poseOf(room: Room, use: InUse): Posed | null {
  if (use.targetObjectId === null || use.verb === null) return null;
  const poses = posesIn.get(room.objects) ?? new Map<string, Posed | null>();
  posesIn.set(room.objects, poses);
  const key = [use.targetObjectId, use.verb, use.seatOn ?? '', use.seat].join('|');
  let posed = poses.get(key);
  if (posed === undefined) {
    posed = posedIn(room, use);
    poses.set(key, posed);
  }
  return posed;
}

function posedIn(room: Room, { targetObjectId, verb, seatOn, seat }: InUse): Posed | null {
  const object = room.objects.find(({ id }) => id === targetObjectId);
  const def =
    object === undefined || verb === null ? undefined : findInteraction(object.kind, verb);
  if (def === undefined) return null;
  if (restPoseFor(def.anim) === undefined) return { anim: def.anim, frame: null };
  const piece = room.objects.find(({ id }) => id === seatOn);
  const frame = piece === undefined ? undefined : restFrameFor(piece, def.anim, seat);
  if (frame === undefined || object === undefined) return { anim: 'stand-use', frame: null };
  return { anim: def.anim, frame: withLaptop(room, object, atTable(frame, room.objects), verb) };
}

/** The same seat, knowing where the laptop he sat down to stands before him. */
function withLaptop(
  room: Room,
  thing: InteriorObjectDef,
  frame: RestFrame,
  verb: InteractionVerb | null = null,
): RestFrame {
  if (thing.kind !== 'laptop') return frame;
  const base = under(room, thing);
  const own = atTable({ ...frame, table: undefined }, [base]);
  const laptop = laptopStand(room.objects, thing, base, own, verb === 'work');
  return laptop === null ? frame : { ...own, laptop };
}

/**
 * Whether a laptop is ever moved for somebody who sits down to it: one that
 * stands before the only chair at its desk is not.
 */
export function laptopMoves(room: Room, thing: InteriorObjectDef): boolean {
  if (thing.kind !== 'laptop') return false;
  return choicesFor(room, thing).some(({ objectId, seat }) => {
    const piece = room.objects.find(({ id }) => id === objectId);
    const frame = piece && restFrameFor(piece, 'sit', seat);
    const stand = frame && withLaptop(room, thing, frame).laptop;
    return stand !== undefined && Math.hypot(stand.x - thing.x, stand.z - thing.z) > LAPTOP.thereM;
  });
}
