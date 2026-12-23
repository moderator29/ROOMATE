/**
 * The shapes a resident is written in.
 *
 * A resident is one of the approved raccoons, out living round Market Row: a
 * job, a temper, and somewhere to be at every hour of the week. They are not an
 * addition to the street crowd (`city/crowd.ts`); they take places in it.
 * The rules that read these shapes are pure and live in
 * `packages/sim/src/residents`.
 *
 * Hours are sim hours, 0 to 24, and may be fractional. The week is the
 * rota's (`WORK_WEEK`): Monday is 0 and move-in day is a Friday.
 */

import type { CharacterId } from '../characters.js';
import type { CrowdModelId, StopKind } from '../city/crowd.js';
import type { Weekday } from '../nightlife/types.js';
import type { PersonalityId } from '../personalities.js';

/** What a resident is up to where they are. Picks the body, the prop and the words. */
export type ResidentDoing =
  /** Indoors, in their own time. */
  | 'home'
  /** Indoors, earning. */
  | 'work'
  /** Indoors, looking at shelves. */
  | 'shop'
  /** Indoors, sat with something hot. */
  | 'eat'
  | 'sweep'
  /** Stood talking to `with`. Both of them have to be there. */
  | 'chat'
  /** Asleep on a bench that is not a bed. */
  | 'nap'
  | 'sit'
  | 'read-phone'
  /** Holding the phone out at arm's length and talking to it. */
  | 'film'
  /** At a counter, not agreeing about the price. */
  | 'haggle'
  | 'browse'
  | 'wait'
  /** Holding a parcel outside a door. */
  | 'deliver'
  /** Looking hard at something that needs mending. */
  | 'inspect'
  | 'perform';

/**
 * Somewhere a resident can be.
 *
 * An outdoor spot hangs off a real thing on the street: the nearest station
 * of a kind to `near`, so it follows the door or the bench if the street is
 * laid out again, and a test fails if the thing is gone.
 */
export interface ResidentSpotDef {
  readonly id: string;
  /** The place id a map shows it under. */
  readonly place: string;
  /** Behind a door: counted there, not drawn on the street. */
  readonly indoors: boolean;
  /** In another district: they walk to this stop and ride. */
  readonly away?: true;
  /**
   * District metres, near the thing it hangs off: measured from the shop's own
   * lot wherever it is a shop's, so it moves when the shop does.
   */
  readonly near: { readonly x: number; readonly z: number };
  /**
   * The very station it hangs off, by id, for anything a building owns: its
   * door, its window, its stall. Left out, the nearest of the kind `by` is.
   */
  readonly on?: string;
  /** The kind of station it hangs off; null for the bare point itself. */
  readonly by: StopKind | null;
  /** Metres along the frontage from it, and out from the wall. */
  readonly along?: number;
  readonly out?: number;
  /**
   * The way they face: `in` at the door or window, `out` to the road,
   * `left` and `right` along the pavement as seen looking in, or `kept` for
   * whatever the station faces (a seat).
   */
  readonly face: 'in' | 'out' | 'left' | 'right' | 'kept';
  /** Light of its own after dark: a shop's glass, a lamp, a stop's board. Nobody idles anywhere else then. */
  readonly lit?: true;
  /** How many residents fit here at once. */
  readonly holds: number;
}

export interface ResidentStop {
  /** The hour they are there from. The walk comes before it. */
  readonly at: number;
  readonly spot: string;
  readonly doing: ResidentDoing;
  /** Who they are there with, for `chat`. */
  readonly with?: string;
}

/** One shape of day, and the weekdays that have it. */
export interface ResidentDay {
  readonly days: readonly Weekday[];
  readonly stops: readonly ResidentStop[];
}

/** What they say to the player. Twelve words or fewer, in a bubble, never a voice. */
/** Morning is before noon, evening from six: what a clock on a phone would agree with. */
export type PartOfDay = 'morning' | 'afternoon' | 'evening';

/**
 * Something a resident says. One that names a time of day or something of the
 * season's says when it is true, and is only said then; a test holds them to it.
 */
export type ResidentLine =
  | string
  | {
      readonly say: string;
      readonly part?: PartOfDay;
      /** Only with snow on the ground, or only without. */
      readonly snow?: boolean;
    };

export interface ResidentLines {
  /** To somebody they have not met. */
  readonly hello: readonly ResidentLine[];
  /** To somebody they know. */
  readonly known: readonly ResidentLine[];
  /** To somebody who ran into them, or walked over what they were doing. */
  readonly object: readonly ResidentLine[];
  /** The next time they see somebody who did. */
  readonly wary: readonly ResidentLine[];
}

export interface ResidentDef {
  /** The approved raccoon this is. Their name is that raccoon's (`residentName`). */
  readonly id: CrowdModelId & CharacterId;
  /** Four words at most. */
  readonly job: string;
  /** Twelve words at most: what the neighbours would say. */
  readonly known: string;
  readonly personality: PersonalityId;
  readonly lines: ResidentLines;
  readonly week: readonly ResidentDay[];
}
