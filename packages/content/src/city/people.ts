/**
 * The people in a place, as data: one shape for every venue.
 *
 * IDEAS.md R-22. The Mend, the airport, and later the station, the hotel
 * lobby, the mall and the club all hold the same four kinds of people:
 * staff at their posts, staff and visitors walking a loop, visitors who
 * wait, and (R-23) a member of staff who can lead the player somewhere. The
 * rules that apply to all of them live in the client's `world/people/` and
 * read these numbers, so spacing and seating are fixed in one place.
 *
 * To put people in a new place (a restaurant, a shop, a station):
 *
 * 1. Give the interior's seats `restAt` anchors (the same anchors a player
 *    sits on). Counters and tills get an `interactAt`.
 * 2. Write one `PlaceCrowdDef` beside the interior:
 *    - `posted`: staff at a post (`busy` for working paws), people served;
 *    - `walkers`: loops of stops (`RoundsDef`), staff on rounds, a cleaner;
 *    - `visitors`: who waits, with the seats they would take, best first,
 *      and a standing spot for when those are full;
 *    - `queues`: lines at a counter that keep moving (`QueueDef`);
 *    - `escort`: which walker leads the player, and the routes they know;
 *    - `bustle`: the passing crowd: doors, stops, seats and trips
 *      (`bustle.ts`). Routes are worked out from the floor.
 * 3. Draw it: `<PlacePeople crowd={MY_CROWD} />` while the player is in the
 *    place, passing `lead={{ route, player }}` while the player needs leading.
 *
 * The client's tests check every crowd for double-booked seats, clumps,
 * people in furniture, and queue and escort paths through furniture; add the
 * new crowd to their lists (`world/people/*.test.ts`).
 */

import type { CharacterId } from '../characters.js';
import type { Outfit } from '../wearables.js';
import type { InteriorDef } from '../apartment/types.js';
import type { RoundsDef } from './hospital.js';
import type { PlaceBustleDef } from './bustle.js';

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
  /** What they stand on, metres: the duckboard behind a stall. Only where people are drawn `together`. */
  readonly floorY?: number;
  readonly build?: { readonly height: number; readonly girth: number };
  /** The work costume over their own look, when the rota puts them on shift (Lane 22). */
  readonly worn?: Outfit;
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

/** A point on the floor, in the interior's metres. */
export interface FloorPoint {
  readonly x: number;
  readonly z: number;
}

/**
 * Customers who queue to be served, and keep queueing: the one at the
 * counter is served for `serveSeconds`, walks away along `leave`, and the
 * rest step up a place. The one who left comes back round to the end of the
 * line, so a queue of five stays a queue of five and is always moving.
 */
export interface QueueDef {
  readonly id: string;
  /** Where the customer being served stands, and which way they face (degrees). */
  readonly served: FloorPoint & { readonly facing: number };
  /** The places in the line, the front first. Each faces the one ahead. */
  readonly line: readonly FloorPoint[];
  /**
   * The way out from `served` and round to the back of the line, as clear
   * straight legs. The last leg ends at the last place anyone is waiting in.
   */
  readonly leave: readonly FloorPoint[];
  /** At most `line.length` people: one at the counter, the rest in line. */
  readonly people: readonly {
    readonly id: string;
    readonly model: CharacterId;
    readonly build?: { readonly height: number; readonly girth: number };
  }[];
  readonly serveSeconds: number;
  /** Metres a second when stepping up or walking off. */
  readonly pace: number;
}

export interface PlaceCrowdDef {
  readonly interior: InteriorDef;
  /** At a post or a set place in a queue: staff, and the people being served. */
  readonly posted: readonly StanderDef[];
  readonly walkers: readonly RoundsDef[];
  readonly visitors: readonly VisitorDef[];
  /** Lines at counters, desks and tills. Left out: nobody queues here. */
  readonly queues?: readonly QueueDef[];
  readonly escort?: EscortDef;
  /**
   * Everyone else: people who come in, stop, sit and leave all day, more at
   * the busy hours (`bustle.ts`). Left out: only the people above.
   */
  readonly bustle?: PlaceBustleDef;
  /**
   * Staff and visitors are drawn by the passing crowd's renderer, with it: a
   * full body for the few near the lens, a light one for the rest. For a room
   * with more people in it than a phone can draw whole. Wants a `bustle`.
   */
  readonly together?: boolean;
}

/**
 * Who is drawn when a place's crowd names one of the player's flatmates. The
 * tables were written before the flat had its four, and a passenger or a
 * doctor with the Freeloader's face is the Freeloader, twice.
 */
const FLATMATE_STAND_INS: Readonly<Partial<Record<CharacterId, CharacterId>>> = {
  boss: 'meterreader',
  billpayer: 'banker',
  freeloader: 'student',
  bosslady: 'influencer',
};

/**
 * Who stands in for a member of a crowd cast as the player's own raccoon, so
 * nobody walks past their twin. The first one that is not the player is used.
 */
export const CROWD_STAND_INS: readonly CharacterId[] = ['caretaker', 'student'];

/** The raccoon a stranger is drawn as: never a flatmate, never the player's own. */
export function strangerFor(model: CharacterId, player: CharacterId): CharacterId {
  const wanted = FLATMATE_STAND_INS[model] ?? model;
  if (wanted !== player) return wanted;
  return CROWD_STAND_INS.find((id) => id !== player) ?? wanted;
}
