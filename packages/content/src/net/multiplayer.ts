/**
 * The numbers behind playing with other people, and which places are shared.
 *
 * Tuning lives here rather than in the server or the client (CLAUDE.md §8),
 * so the server's limits and the client's buttons can never disagree.
 */

import { SHUT_NEIGHBOURS, PORTALS } from '../building/index.js';
import { HOME_UNIT, SEED_DISTRICT, SEED_PLACES } from '../city/places.js';
import { coins } from '../money.js';
import { MOVEMENT } from '../palette.js';
import { VEHICLE_KINDS } from '../transit/vehicles.js';

/** The fastest anything in the game goes, in metres a second. */
const FASTEST_VEHICLE = Math.max(...VEHICLE_KINDS.map((kind) => kind.topSpeedKph)) / 3.6;

/**
 * Comedy in a shared flat. The arrival gate itself (twenty seconds, a metre
 * walked) is `COMEDY_TUNING.arrival`, the same numbers the game uses alone;
 * this is only what having more than one player adds.
 */
export const COMEDY_ROOM = {
  /**
   * A flat waits for its newest arrival before any scene starts, but not
   * for ever: after this long one idle joiner no longer holds everybody up.
   */
  householdWaitSeconds: 90,
} as const;

export const MULTIPLAYER = {
  /**
   * How many raccoons one shared place holds before the server opens a
   * second copy of it. A phone draws every one of them, so this is a frame
   * budget as much as a social one.
   */
  placeMaxPlayers: 16,
  /**
   * How long a flat stays open with nobody in it, in seconds. Long enough to
   * pop out to the shop and come back to the same code, so an invite sent a
   * minute ago still works.
   */
  houseEmptyGraceSeconds: 300,
  /** How long a dropped player keeps their place, in seconds. */
  reconnectSeconds: 60,
  /**
   * The fastest a pose may move between two reports, in metres a second.
   * The quickest vehicle, with headroom for a late packet.
   */
  maxPoseSpeed: Math.max(MOVEMENT.runSpeed, FASTEST_VEHICLE) * 1.25,
  /** Slack on top of that, in metres, for the very first pose after a gap. */
  poseSlackMetres: 1.5,
  /** Indoors nobody drives: a flat holds a pose to a run times this. */
  flatPoseHeadroom: 1.5,
  /**
   * A pose held back at a wall for this long is believed again, in seconds,
   * so a client and a server that disagree about a wall cannot stay apart.
   */
  poseBlockedResyncSeconds: 3,
  /**
   * How far from the middle of a public place a pose may be, in metres. The
   * district is the biggest place there is; nothing is further than this.
   */
  placeHalfExtentMetres: 400,
  /** Retry waits after the server could not be reached, in seconds. */
  retrySeconds: [3, 8, 20, 45] as readonly number[],
} as const;

/**
 * Holding a shared thing: a seat, a bed, a cooker. The server's numbers;
 * the client reads the same ones to know when to ask again.
 */
export const HOLDS = {
  /** How far away a player may be when they pick a thing to walk to, in metres. */
  claimMetres: 14,
  /** How long they have to get there before the thing is free again. */
  approachSeconds: 10,
  /** How close counts as there. A little over the reach, for a late pose. */
  arriveMetres: 1.9,
  /** Further than this from the thing and the hold is let go. */
  leashMetres: 3.2,
  /** A settled hold lasts this long without being asked for again. */
  leaseSeconds: 45,
  /** How often the client asks again while it is still using the thing. */
  renewSeconds: 15,
  /** How long a dropped player's hold waits for them to come back. */
  dropGraceSeconds: 15,
  /** Between two claims from one player, in milliseconds. */
  cooldownMs: 250,
} as const;

/** Sending Coin to the raccoon in front of you. */
export const COIN_SEND = {
  /** "In front of you": this close, in metres. */
  reachMetres: 3,
  /** The most one send may carry. */
  maxMinor: coins(500),
  /** The one-tap amounts on the sheet. */
  quickMinor: [coins(5), coins(10), coins(20), coins(50)] as readonly number[],
  /** Between two sends from the same player, in milliseconds. */
  cooldownMs: 3000,
  /** How long the server waits for Supabase before calling it failed. */
  timeoutMs: 8000,
} as const;

/**
 * The online row in the shipped game: the chip, the keys and the toasts.
 *
 * Tuning, so it lives here rather than in the component (CLAUDE.md §8).
 */
export const PLAY_BAR = {
  /** How long a toast stays up, in milliseconds. */
  toastMs: 2400,
  /** How often "who is in front of me" is asked again, in milliseconds. */
  nearMs: 250,
} as const;

/** The fields of a place this list reads. */
interface ListedPlace {
  readonly id: string;
  readonly status: string;
  readonly venue?: { readonly kind: string };
}

/**
 * Every place a shared room may be opened for.
 *
 * The street and everything a portal or the map can put a player in, less
 * the homes: every home is private like the player's own flat, reached
 * only by its code, never opened as a shared room (a `home` venue is a
 * home whoever's it is). The neighbours' flats are shut anyway, and listed
 * here so a client cannot name one. Exported for the test.
 */
export function publicPlacesOf(
  places: readonly ListedPlace[],
  portals: readonly { readonly from: string; readonly to: string | null }[],
): ReadonlySet<string> {
  const ids = new Set<string>([SEED_DISTRICT]);
  for (const portal of portals) {
    ids.add(portal.from);
    if (portal.to !== null) ids.add(portal.to);
  }
  for (const place of places) {
    if (place.status === 'open') ids.add(place.id);
  }
  for (const place of places) {
    if (place.venue?.kind === 'home') ids.delete(place.id);
  }
  ids.delete(HOME_UNIT);
  for (const shut of SHUT_NEIGHBOURS) ids.delete(shut);
  return ids;
}

const PUBLIC_PLACES = publicPlacesOf(SEED_PLACES, PORTALS);

/** True for a place everybody in it shares: the street, a shop, a landing. */
export function isPublicPlace(id: string): boolean {
  return PUBLIC_PLACES.has(id);
}

/** True for the player's own flat, which is private to its flatmates. */
export function isPrivateFlat(id: string): boolean {
  return id === HOME_UNIT;
}

/**
 * Whether live voice starts switched on in a place, for a player who has
 * never touched the switch.
 *
 * Your own flat: on, because the only people in it are the flatmates you
 * invited, and talking out loud at home is the point of it.
 *
 * Anywhere public: off. A street holds sixteen strangers, and taking part in
 * live voice means answering a call, which hands whoever called your device's
 * network addresses. Nobody is put in that position by a default; the switch
 * in Safety turns it on, and the microphone key is the second yes.
 */
export function liveVoiceDefaultsOn(placeId: string): boolean {
  return isPrivateFlat(placeId);
}
