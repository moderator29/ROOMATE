/**
 * The people behind the other doors of Number 14.
 *
 * `docs/refs/city/04-dollshouse-block-many-floors.png` is a block of flats
 * cut open with a different life in every home, and until this file the
 * player lived in 3B with no idea that 3A, 3C or 5C had anybody in them at
 * all. The doors were drawn and shut and each gave one fixed line, for ever.
 *
 * A neighbour here is four honest facts and nothing more: where they live,
 * when they are in, what you hear through the door when they are, and what
 * the landing tells you when they are not. Everything the game says about
 * them is computed from those — `docs/FEEL.md` §10, a screen shows the real
 * thing or it is not drawn — so a neighbour cannot be at home in the block
 * view and out on the landing in the same minute.
 *
 * Country-neutral, as CLAUDE.md §5 requires: they are a shift, a dog and a
 * silence, and none of them is from anywhere.
 */

import type { CharacterId } from '../characters.js';
import { HOME_FLOOR, NEIGHBOUR_3A, NEIGHBOUR_3C, NEIGHBOUR_5C, TOP_FLOOR } from '../city/places.js';

/** An hour range on the 24-hour clock, from inclusive, to exclusive. */
export type HourRange = readonly [number, number];

export interface NeighbourDef {
  /** The unit's place id, so the map and the block view agree on one key. */
  readonly place: string;
  /** What is on the door: '3A'. */
  readonly plate: string;
  /** The landing they open onto. */
  readonly floor: string;
  /** Storeys above the ground, for the block view's stack. */
  readonly level: number;
  /**
   * Who they are, if the cast has them. Null means nobody has ever seen
   * them, which is a fact about 3A rather than a gap in this table.
   */
  readonly character: CharacterId | null;
  /** On the plate and on the card. */
  readonly name: string;
  /** One line about the home. Twelve words or fewer; it has to fit a phone. */
  readonly line: string;
  /**
   * When they are in, as hour ranges. A range that wraps midnight is written
   * as two, so the lookup stays a comparison and never a special case.
   */
  readonly atHome: readonly HourRange[];
  /** Whether knocking gets the door opened, rather than only answered. */
  readonly answers: boolean;
  /** What you get when you knock and they are in. */
  readonly knock: string;
  /** What you get when you knock and they are out. */
  readonly away: string;
}

/**
 * Three neighbours, one of them the landing's memory.
 *
 * `docs/SUGGESTIONS.md` #141 left the role open: somebody on your own floor
 * who knows who came in late and who the Landlord is chasing, with a door of
 * their own and no country attached. The Night Nurse already in the cast is
 * the answer to it — she is out all night and in all day, which is exactly
 * who sees the rest of the building arrive — so 3C is hers, and she is the
 * one neighbour on the third floor who opens the door.
 */
export const NEIGHBOURS: readonly NeighbourDef[] = [
  {
    place: NEIGHBOUR_3A,
    plate: '3A',
    floor: HOME_FLOOR,
    level: 3,
    character: null,
    name: 'Flat 3A',
    line: 'Somebody lives here. You have never seen them.',
    /* The post goes in and the milk goes out, and nobody is ever caught
       doing either. Written as a routine all the same, so the block view can
       show a light on behind the door without the game claiming a face. */
    atHome: [
      [0, 7],
      [19, 24],
    ],
    answers: false,
    knock: 'Something moves behind 3A, then stops. Nobody comes.',
    away: 'No light under 3A. There rarely is.',
  },
  {
    place: NEIGHBOUR_3C,
    plate: '3C',
    floor: HOME_FLOOR,
    level: 3,
    character: 'nurse',
    name: 'The Night Nurse',
    line: 'Works nights. Knows exactly who came in late.',
    /* Home from the shift at seven, asleep, up in the afternoon, gone by
       nine at night. The one neighbour whose hours are the inverse of yours,
       which is why she is the one who sees the building. */
    atHome: [[7, 21]],
    answers: true,
    knock: 'She opens the door in her coat. She has heard everything.',
    away: 'On a shift. Her door is cold and her mat is straight.',
  },
  {
    place: NEIGHBOUR_5C,
    plate: '5C',
    floor: TOP_FLOOR,
    level: 5,
    character: null,
    name: 'Flat 5C',
    line: 'The one with the dog that answers the bell.',
    atHome: [
      [0, 9],
      [17, 24],
    ],
    answers: false,
    knock: 'The dog answers. It is not going to fetch anybody.',
    away: 'Out, both of them. The lead is gone from the hook.',
  },
];

/** True when this neighbour is in at that hour of the day. */
export function isHomeAt(neighbour: NeighbourDef, hour: number): boolean {
  const h = ((hour % 24) + 24) % 24;
  return neighbour.atHome.some(([from, to]) => h >= from && h < to);
}

/** The neighbour at a unit's place id, if anybody lives there. */
export function neighbourAt(place: string): NeighbourDef | null {
  return NEIGHBOURS.find((neighbour) => neighbour.place === place) ?? null;
}

/** Everybody whose door opens onto this landing. */
export function neighboursOn(floor: string): readonly NeighbourDef[] {
  return NEIGHBOURS.filter((neighbour) => neighbour.floor === floor);
}

/** What knocking on that door gets you, at this hour. */
export function knockLine(neighbour: NeighbourDef, hour: number): string {
  return isHomeAt(neighbour, hour) ? neighbour.knock : neighbour.away;
}

/**
 * The door objects on the landings, by the unit they belong to.
 *
 * The portal data names an object; the block view and the plates on the
 * doors need the other direction. One table rather than a search, because a
 * door that gains a neighbour should not need the renderer edited.
 */
export const UNIT_DOORS: Readonly<Record<string, string>> = {
  'door-3a': NEIGHBOUR_3A,
  'door-3c': NEIGHBOUR_3C,
  'door-5c': NEIGHBOUR_5C,
};

/** The neighbour a landing door belongs to, if it is a home's front door. */
export function neighbourAtDoor(objectId: string): NeighbourDef | null {
  const place = UNIT_DOORS[objectId];
  return place === undefined ? null : neighbourAt(place);
}

/**
 * What is painted on each door of the building, by object id.
 *
 * A landing with three identical brown leaves on it tells a player nothing
 * about which one is theirs. The plates are the building's own numbering,
 * and they are the only words on a landing: CLAUDE.md §6 keeps interface
 * text out of the world, and a flat number is not interface.
 */
export const DOOR_PLATES: Readonly<Record<string, string>> = {
  'door-3a': '3A',
  'door-3b': '3B',
  'door-3c': '3C',
  'door-5c': '5C',
};
