/**
 * The people in a place, as data: one shape for every venue.
 *
 * IDEAS.md R-22. The Mend, the airport, and later the station, the hotel
 * lobby, the mall and the club all hold the same four kinds of people:
 * staff at their posts, staff and visitors walking a loop, visitors who
 * wait, and (R-23) a member of staff who can lead the player somewhere. The
 * rules that apply to all of them live in the client's `world/people/` and
 * read these numbers, so spacing and seating are fixed in one place.
 */

import type { CharacterId } from '../characters.js';
import type { InteriorDef } from '../apartment/types.js';
import type { RoundsDef } from './hospital.js';

/** Somebody at their post: an agent, an officer, a nurse behind a desk. */
export interface StanderDef {
  readonly id: string;
  readonly model: CharacterId;
  readonly x: number;
  readonly z: number;
  /** Degrees, 0 is +Z. */
  readonly facing: number;
  /** Doing something with their paws: scanning, typing, holding a phone. */
  readonly busy: boolean;
  readonly build?: { readonly height: number; readonly girth: number };
}

/**
 * A visitor who is waiting. They take a free seat first, from the objects
 * they would sit on in order of preference; only when every one of those is
 * full do they stand, at their standing spot, and only if the spot is not
 * already crowded.
 */
export interface VisitorDef {
  readonly id: string;
  readonly model: CharacterId;
  /** Objects with rest anchors, most wanted first. Empty: a visitor who stands. */
  readonly seats: readonly string[];
  /** Where they stand when there is no seat. Left out, they wait outside. */
  readonly stand?: { readonly x: number; readonly z: number; readonly facing: number };
  /** Busy while standing: on a phone, reading the board. */
  readonly busy?: boolean;
  readonly build?: { readonly height: number; readonly girth: number };
}

/** A member of staff who can lead the player: who, and from which loop. */
export interface EscortDef {
  /** The walker who leaves their loop to lead. */
  readonly walkerId: string;
  /** Metres a second while leading: a little slower than the player walks. */
  readonly pace: number;
  /** They stop and wait when the player falls further behind than this. */
  readonly waitBeyond: number;
  /**
   * The way to each place they lead to, as clear straight legs: they walk it
   * backwards to fetch the player and forwards to lead them. The last point
   * is where they stop, beside the place rather than on it.
   */
  readonly routes: Readonly<Record<string, readonly { readonly x: number; readonly z: number }[]>>;
}

export interface PlaceCrowdDef {
  readonly interior: InteriorDef;
  /** At a post or a set place in a queue: staff, and the people being served. */
  readonly posted: readonly StanderDef[];
  readonly walkers: readonly RoundsDef[];
  readonly visitors: readonly VisitorDef[];
  readonly escort?: EscortDef;
}

/**
 * Spacing for every crowd in the game. A standing visitor is not put down
 * where `maxNear` people already stand within `radius` metres (founder:
 * "characters jam-packed in one place"); a queue is spaced by staff data,
 * not by this.
 */
export const CROWD_SPACING = {
  radius: 1.2,
  maxNear: 2,
  /** Never closer than this to anybody else standing. */
  minGap: 0.62,
} as const;
