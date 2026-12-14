/**
 * The world, as travel needs to read it: what is reachable, what a journey
 * costs, and where it puts the player down.
 *
 * The arithmetic is not here. Fares and distances are `packages/world`'s
 * `travelBetween`; the rules of a journey and the landing it ends at are
 * `packages/sim`'s `travel/`. This is the wiring between them and the one
 * place that knows which places the renderer can actually mount.
 */

import { INTERIORS, SEED_DISTRICT, TRAVEL_LANDING, TRAVEL_MODES } from '@roomate/content';
import { travelTarget, type PlaceFacts, type TravelTarget } from '@roomate/sim';
import {
  ancestryOf,
  canAfford,
  clearLanding,
  facingRadians,
  travelBetween,
  type PlaceNode,
  type TravelOption,
} from '@roomate/world';
import { MARKET_ROW_LAYOUT, MARKET_ROW_OBSTACLES } from '../world/marketRow.ts';
import { WORLD } from '../world/place/arrive.ts';
import { asPlaceId } from './mapSource.ts';

/**
 * Every place the game can put a player in: the interiors that are built,
 * and the street itself. A place that is not one of these is still a real
 * destination — you arrive at its door, on the street outside.
 */
export const DRAWABLE: readonly string[] = [...Object.keys(INTERIORS), SEED_DISTRICT];

/** How far out from a door a raccoon stands when it arrives there. */
const DOORSTEP_M = 1.4;

/**
 * The doorstep of a building the street generator placed, in district
 * metres. The generated street knows where its own doors are, and that beats
 * any coordinate a place file could declare.
 *
 * `entrance.facing` points at the door — the same convention an interaction
 * point carries, because somebody standing at a door is looking at it. So
 * the doorstep is a pace back *along* that direction, which is the pavement,
 * and the arriving raccoon keeps the facing and is looking at the way in.
 * Checked against the generator: the market hall's footprint ends at z 16.6
 * and its door is at z 17.8, so the pavement is z 19.2 and not z 16.4.
 */
const DOORSTEPS: ReadonlyMap<string, { x: number; z: number; facing: number }> = new Map(
  MARKET_ROW_LAYOUT.buildings
    .filter((building) => building.place !== null)
    .map((building) => {
      const facing = facingRadians(building.entrance.facing);
      return [
        building.place ?? '',
        {
          x: building.entrance.x - Math.sin(facing) * DOORSTEP_M,
          z: building.entrance.z - Math.cos(facing) * DOORSTEP_M,
          facing,
        },
      ] as const;
    }),
);

const FACTS: PlaceFacts = {
  offsetOf: (id) => {
    const node = nodeOf(id);
    return node === null ? null : { x: node.position.x, z: node.position.z };
  },
  arrivalOf: (id) => {
    const node = nodeOf(id);
    return node === null ? null : node.arrival;
  },
  isDrawable: (id) => DRAWABLE.includes(id),
};

export function nodeOf(id: string): PlaceNode | null {
  const placeId = asPlaceId(id);
  if (placeId === null) return null;
  return WORLD.nodes.get(placeId) ?? null;
}

/**
 * Where travelling to this place leaves the player.
 *
 * A place with an interior is entered. A place without one — the market hall
 * today — leaves the player on its doorstep, which is a real arrival in the
 * world and not a screen that closes on nothing. Null means the world data
 * cannot place it at all, and such a place is never offered.
 */
export function targetFor(to: string): TravelTarget | null {
  const doorstep = DOORSTEPS.get(to);
  if (doorstep !== undefined && !DRAWABLE.includes(to)) {
    return { place: SEED_DISTRICT, landing: doorstep, inside: false };
  }
  const id = asPlaceId(to);
  if (id === null) return null;
  const target = travelTarget([...ancestryOf(id)], FACTS);
  if (target === null || target.place !== SEED_DISTRICT) return target;
  /*
   * A block's arrival is written in the world graph, and the building on
   * that spot was put there by the street generator, which never read it.
   * Blocks D, G and H landed inside a building, with the camera inside its
   * walls. The street is the one place with obstacles to stand clear of.
   */
  const standing = clearLanding(target.landing, MARKET_ROW_OBSTACLES, TRAVEL_LANDING);
  if (standing === null) return null;
  return { ...target, landing: { ...target.landing, x: standing.x, z: standing.z } };
}

/** Whether a place can be travelled to at all: open, and placeable. */
export function reachable(to: string): boolean {
  const node = nodeOf(to);
  if (node === null || node.status !== 'open') return false;
  return targetFor(to) !== null;
}

/**
 * Whether a mode runs from where the player is standing.
 *
 * `always` is on foot. `district` means it can be called to any address
 * inside a district — which is why the cab has a four minute wait rather
 * than a kerb to stand on. `hub` means a terminal: a place with transport
 * at it, or inside one.
 */
/** One row of the fare table, as content declares it. */
export type ModeDef = (typeof TRAVEL_MODES)[number];

export function modeRuns(mode: ModeDef, from: string): boolean {
  if (mode.available === 'always') return true;
  const id = asPlaceId(from);
  if (id === null) return false;
  const chain = ancestryOf(id);
  if (mode.available === 'district') {
    return chain.some((step) => WORLD.nodes.get(step)?.kind === 'district');
  }
  return chain.some((step) => WORLD.nodes.get(step)?.venue?.kind === 'transport');
}

/** One option on the chooser: the mode, its fare, its minutes, its verdict. */
export interface TravelChoice {
  readonly option: TravelOption;
  /** False when the mode does not serve this journey at all. */
  readonly offered: boolean;
  /** False when the fare is more than the purse holds. */
  readonly affordable: boolean;
}

/**
 * Every way of getting from here to there, cheapest in minutes first.
 *
 * A mode that does not run from here is left out entirely rather than shown
 * as a dead row. A mode that runs but is too dear for the purse is shown,
 * priced, and refused with a reason, because a fare you cannot pay yet is
 * information and a hidden one is a mystery.
 */
export function choicesFor(
  from: string,
  to: string,
  balanceMinor: number,
): readonly TravelChoice[] {
  const modes = TRAVEL_MODES.filter((mode) => modeRuns(mode, from));
  const id = asPlaceId(from);
  const target = asPlaceId(to);
  if (id === null || target === null) return [];
  return travelBetween(WORLD, id, target, modes).map((option) => ({
    option,
    offered: option.offered,
    affordable: canAfford(option, balanceMinor),
  }));
}

/**
 * The way the player would most likely take, with its real price.
 *
 * The city references' one good idea is that a place states what it costs
 * before you commit to it, rather than after. A row on the map can carry one
 * line, so it carries this: the cheapest fare, and among equal fares the
 * quickest. Walking is free and therefore usually wins, which is the honest
 * answer — the chooser still offers every way that runs.
 *
 * Null when nothing runs from here to there, which is a different sentence
 * from a fare of nothing and has to stay distinguishable.
 */
export function cheapestWay(from: string, to: string, balanceMinor: number): TravelChoice | null {
  let best: TravelChoice | null = null;
  for (const choice of choicesFor(from, to, balanceMinor)) {
    if (!choice.offered) continue;
    if (best === null) {
      best = choice;
      continue;
    }
    const cheaper = choice.option.coins - best.option.coins;
    if (cheaper < 0 || (cheaper === 0 && choice.option.minutes < best.option.minutes)) {
      best = choice;
    }
  }
  return best;
}
