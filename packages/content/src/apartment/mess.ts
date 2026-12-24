/**
 * The dirty version of the flat: where the mess stands, and how bad things
 * have to get before each piece of it appears.
 *
 * The flat has had a `cleanliness` number since the first week and every
 * prop in it was drawn clean whatever that number said, so a neglected flat
 * and a spotless one were the same picture with a different bar on the HUD.
 * This is the data that fixes that. Form from
 * `docs/refs/props/sheet-13-mess-damage.png`; colour from the palette,
 * because a mess that invents a colour costs the whole flat a draw call.
 *
 * Two kinds of thing live here, and they are not the same kind of thing:
 *
 * - **Mess** is the flat getting away from four raccoons. It is keyed to
 *   `cleanliness`, it appears as that number falls and it goes the moment
 *   somebody does the washing up. Ten of the fifteen are mess.
 * - **Faults** are breakages: a cracked pane, a burst pipe, a snapped chair
 *   leg, a blown bulb, a tap that will not stop. Neglect does not crack a
 *   window, so these are not keyed to cleanliness. They are driven by a set
 *   of fault ids, which nothing fills yet — there is no breakage system in
 *   the sim. The geometry is built and placed and the switch is wired; what
 *   is missing is the thing that throws it.
 *
 * Every state is an ordinary `ObjectDef` of kind `mess`, so it goes through
 * the flat's own merged prop path — one builder per state, then merged by
 * material — and a filthy flat costs no more draw calls than a clean one as
 * long as the builders paint with colours the flat already uses.
 *
 * One thing to know before moving any of these: `mess` is not in the
 * client's `WALL_MOUNTED` set, so a mess object is never cleared away with
 * a wall the camera looks over. The two states that hang on a wall — the
 * damp patch and the cracked pane — are both on the flat's north wall,
 * which is exterior and never cut. Put either on a low wall and it will
 * hang in mid-air once the camera drops that wall.
 *
 * Nothing in here is grim. The flat needs tidying; it is not a health
 * hazard. No insects, nothing rotten, nothing a player would rather not
 * look at.
 */

import { REST } from '../interactions.js';
import type { ObjectDef, RoomId } from './types.js';

/** One of the fifteen states on sheet 13. */
export type MessId =
  // Mess: keyed to cleanliness.
  | 'dishes'
  | 'bed'
  | 'pans'
  | 'laundry'
  | 'rubbish'
  | 'bin'
  | 'spill'
  | 'prints'
  | 'cushion'
  | 'damp'
  // Faults: keyed to breakages, which nothing reports yet.
  | 'drip'
  | 'crack'
  | 'pipe'
  | 'chair'
  | 'bulb';

/** What brings a state out: the flat going downhill, or something breaking. */
export type MessCause =
  { readonly kind: 'cleanliness'; readonly below: number } | { readonly kind: 'fault' };

export interface MessStateDef {
  readonly id: MessId;
  readonly cause: MessCause;
  readonly room: RoomId;
  /** Centre of the footprint, in metres, as `ObjectDef` measures it. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** Metres from the floor to the state's underside, as `ObjectDef` does. */
  readonly elevation?: number;
  readonly rotation: number;
}

const cleanlinessBelow = (below: number): MessCause => ({ kind: 'cleanliness', below });
const FAULT: MessCause = { kind: 'fault' };

/**
 * The fifteen states, where each one stands, and the order the flat falls
 * apart in.
 *
 * The thresholds are spread from 70 down to 16 rather than bunched at
 * `ECONOMY.messyBelow`, so the room degrades a piece at a time and a player
 * who lets one day slide sees one new thing rather than a flat that flips
 * from showroom to tip between two ticks. The first two appear above the
 * messy line on purpose: the washing up and an unmade bed are what an
 * ordinary lived-in flat looks like, not a warning.
 *
 * Positions are measured against `flat-3b.ts`: a state that sits on a prop
 * carries that prop's x, z and surface height, so the dishes are in the
 * sink and not beside it.
 */
export const MESS_STATES: readonly MessStateDef[] = [
  // --- Mess, in the order it arrives ------------------------------- //
  {
    // Piled in the sink basin: `sink` stands at 11.6, 1.2 and is 0.95 tall.
    id: 'dishes',
    cause: cleanlinessBelow(70),
    room: 'kitchen',
    x: 11.6,
    z: 1.2,
    width: 0.6,
    depth: 0.5,
    height: 0.26,
    elevation: 0.95,
    rotation: 0,
  },
  {
    // Over `bed-b`, whose quilt tops out a shade under 0.6.
    id: 'bed',
    cause: cleanlinessBelow(64),
    room: 'bedroom-b',
    x: 6.8,
    z: 7.78,
    width: 1.2,
    depth: 2,
    height: 0.3,
    elevation: 0.5,
    rotation: 0,
  },
  {
    // On the hob: `cooker` stands at 10.4, 0.45 with a 0.92 top.
    id: 'pans',
    cause: cleanlinessBelow(58),
    room: 'kitchen',
    x: 10.4,
    z: 0.45,
    width: 0.46,
    depth: 0.46,
    height: 0.3,
    elevation: 0.92,
    rotation: 0,
  },
  {
    // The laundry nook floor, between the washer and the basket.
    id: 'laundry',
    cause: cleanlinessBelow(52),
    room: 'laundry',
    x: 13.95,
    z: 5.8,
    width: 0.62,
    depth: 0.44,
    height: 0.26,
    rotation: 0,
  },
  {
    // Kitchen floor, short of the bin, which is the whole joke.
    id: 'rubbish',
    cause: cleanlinessBelow(46),
    room: 'kitchen',
    x: 9.1,
    z: 3.1,
    width: 0.9,
    depth: 0.7,
    height: 0.14,
    rotation: 0,
  },
  {
    // Heaped out of the top of `bin-bag` at 8.45, 2.3, which is 0.6 tall.
    id: 'bin',
    cause: cleanlinessBelow(40),
    room: 'kitchen',
    x: 8.45,
    z: 2.3,
    width: 0.5,
    depth: 0.5,
    height: 0.3,
    elevation: 0.5,
    rotation: 0,
  },
  {
    // On the living-room rug, which runs 2.7 to 5.7 by 1.9 to 3.9, on the
    // open side of it: behind the sofa the camera never sees it.
    id: 'spill',
    cause: cleanlinessBelow(34),
    room: 'living',
    x: 3.15,
    z: 2.05,
    width: 0.6,
    depth: 0.5,
    height: 0.09,
    elevation: 0.02,
    rotation: 0,
  },
  {
    // In from the front door at 0.1, 2.7, across the hall mat and on.
    id: 'prints',
    cause: cleanlinessBelow(28),
    room: 'hall',
    x: 1.5,
    z: 2.8,
    width: 2,
    depth: 0.8,
    height: 0.02,
    elevation: 0.02,
    rotation: 0,
  },
  {
    // Along the near arm of the sofa at 4.2, 3.9. The seat was the obvious place and the wrong one: the sofa has
    // its back to the camera, so nothing on the cushions is ever seen.
    id: 'cushion',
    cause: cleanlinessBelow(22),
    room: 'living',
    x: 5.19,
    z: 3.92,
    width: 0.22,
    depth: 0.6,
    height: 0.14,
    elevation: REST.seat.cut.armrestM,
    rotation: 0,
  },
  {
    // Rising off the rail on the living room's north wall, in the one gap
    // between the window's curtains and the first picture frame.
    id: 'damp',
    cause: cleanlinessBelow(16),
    room: 'living',
    x: 4.7,
    z: 0.101,
    width: 0.7,
    depth: 0.04,
    height: 0.42,
    elevation: 1.6,
    rotation: 0,
  },

  // --- Faults, which neglect does not cause ------------------------ //
  {
    // The bathroom basin at 9.4, 7, turned 90 like the basin itself.
    id: 'drip',
    cause: FAULT,
    room: 'bathroom',
    x: 9.4,
    z: 7,
    width: 0.5,
    depth: 0.55,
    height: 0.9,
    rotation: 90,
  },
  {
    // Across the living-room window at 3, 0.1, hung at 0.95.
    id: 'crack',
    cause: FAULT,
    room: 'living',
    x: 3,
    z: 0.1,
    width: 1.6,
    depth: 0.12,
    height: 1.2,
    elevation: 0.95,
    rotation: 0,
  },
  {
    // On the laundry wall behind the washer, floor to waist height: the
    // puddle it makes is part of the same object.
    id: 'pipe',
    cause: FAULT,
    room: 'laundry',
    x: 14.15,
    z: 5.14,
    width: 0.8,
    depth: 0.3,
    height: 1.3,
    rotation: 0,
  },
  {
    // Standing on three legs in the kitchen's free corner, clear of both
    // the plant and the rubbish.
    id: 'chair',
    cause: FAULT,
    room: 'kitchen',
    x: 9.6,
    z: 4.1,
    width: 0.46,
    depth: 0.46,
    height: 0.9,
    rotation: 0,
  },
  {
    // Hanging over the hall, clear of the door swing and the mat.
    id: 'bulb',
    cause: FAULT,
    room: 'hall',
    x: 1.7,
    z: 1.6,
    width: 0.16,
    depth: 0.16,
    height: 0.72,
    elevation: 1.78,
    rotation: 0,
  },
];

/** How a mess object's id is spelled, so the scene can find its builder. */
export const MESS_ID_PREFIX = 'mess-';

/** The object id a state is placed under. */
export const messObjectId = (id: MessId): string => `${MESS_ID_PREFIX}${id}`;

/** Which state an object id names, or nothing if it names no state at all. */
export function messIdOf(objectId: string): MessId | undefined {
  if (!objectId.startsWith(MESS_ID_PREFIX)) return undefined;
  const rest = objectId.slice(MESS_ID_PREFIX.length);
  return MESS_STATES.find((state) => state.id === rest)?.id;
}

/** What the flat's state is, as far as the mess is concerned. */
export interface MessView {
  /** The household's cleanliness, 0 to 100. */
  readonly cleanliness: number;
  /** Which things are broken. Nothing fills this yet; see the file header. */
  readonly faults?: readonly MessId[];
}

const toObject = (state: MessStateDef): ObjectDef => ({
  id: messObjectId(state.id),
  kind: 'mess',
  room: state.room,
  x: state.x,
  z: state.z,
  width: state.width,
  depth: state.depth,
  height: state.height,
  ...(state.elevation === undefined ? {} : { elevation: state.elevation }),
  rotation: state.rotation,
  // Nothing here stops a raccoon. Walking through a puddle is the point;
  // getting stuck on one is a bug report.
  solid: false,
});

/**
 * Which pieces of mess are on the floor right now, as objects the scene
 * builds exactly as it builds the furniture.
 *
 * Pure, and sorted the way `MESS_STATES` lists them, so the same flat state
 * always gives the same list and the merge is stable.
 */
export function messObjects(view: MessView): readonly ObjectDef[] {
  const faults = view.faults ?? [];
  return MESS_STATES.filter((state) =>
    state.cause.kind === 'fault' ? faults.includes(state.id) : view.cleanliness < state.cause.below,
  ).map(toObject);
}
