/**
 * Where the flatmates are, for everything that wants to know: the flat, the
 * street, the shops and the map ask here and are told the same.
 *
 * The timetable is the simulation's (`packages/sim/src/outings`). This gives
 * it the world it needs (how long each walk is, which doors are open) and
 * keeps the one thing it cannot work out: which outings were called off
 * because somebody was needed at home.
 */

import { create } from 'zustand';
import { CHAPTERS, CLOCK, FLAT_3B, HOME_UNIT, OUTINGS, type CharacterId } from '@roomate/content';
import {
  currentObjective,
  mateWhereabouts,
  milkOwed,
  openStateAt,
  outingsOn,
  rotaMinute,
  stayIn,
  walkMinutes,
  walkRoute,
  type MateWhereabouts,
  type Outing,
  type OutingWorld,
  type SimClock,
} from '@roomate/sim';
import { houseCast } from '../game/household.ts';
import { useGameStore } from '../game/store.ts';
import { REGISTRY, STREETS, playerPoint, recordOf } from '../map/registry.ts';
import { useNetStore } from '../net/store.ts';
import { useProfile } from './profile.ts';
import { useStorySave } from './storySave.ts';

const AT_HOME: MateWhereabouts = { at: 'home' };

/** Minutes of pavement from the building's door to a place's, or null where there is none. */
function walkTo(place: string): number | null {
  const record = recordOf(place);
  if (record === null) return null;
  const way = walkRoute(STREETS, playerPoint(HOME_UNIT, null), record.door ?? record.point);
  return way.basis === 'street' ? walkMinutes(way.metres) : null;
}

const walks = new Map<string, number | null>();

const worldFor = (player: CharacterId): OutingWorld => ({
  cast: houseCast(player).map(({ id }) => id),
  seed: FLAT_3B.id,
  walk: (place) => {
    let known = walks.get(place);
    if (known === undefined) {
      known = walkTo(place);
      walks.set(place, known);
    }
    return known;
  },
  open: (place, minuteOfDay) => {
    const record = REGISTRY.byId.get(place);
    return record !== undefined && openStateAt(record.hours, minuteOfDay).open;
  },
});

let world: { readonly player: CharacterId; readonly it: OutingWorld } | null = null;

/** The week of the flat this player lives in. */
export function outingWorld(): OutingWorld {
  const player = useProfile.getState().characterId;
  if (world?.player !== player) world = { player, it: worldFor(player) };
  return world.it;
}

/** With friends in the flat they are the flatmates, and nobody is sent anywhere. */
const playingAlone = (): boolean => useNetStore.getState().status !== 'connected';

export interface OutingsStore {
  /** The ids of outings that were called off, a day or two back at most. */
  readonly stayedIn: readonly string[];
  readonly keep: (stayedIn: readonly string[]) => void;
}

export const useOutings = create<OutingsStore>((set) => ({
  stayedIn: [],
  keep: (stayedIn) => {
    set({ stayedIn });
  },
}));

/** Whether something at home is about him, so that he cannot go now. */
export function neededAtHome(who: CharacterId): boolean {
  const { pendingEvent, confrontation } = useGameStore.getState();
  if (pendingEvent !== null || confrontation !== null) return true;
  const objective = currentObjective(useStorySave.getState().story, CHAPTERS);
  return objective?.kind === 'talk' && objective.with.includes(who);
}

/**
 * Lets the day decide, over the minutes just lived, who is not going after
 * all. He is asked as he gets up to go, not as he reaches the door.
 */
export function passOutings(before: SimClock, after: SimClock): void {
  if (!playingAlone()) return;
  const span = {
    after: rotaMinute(before) + OUTINGS.toTheDoor,
    upTo: rotaMinute(after) + OUTINGS.toTheDoor,
  };
  if (span.upTo <= span.after) return;
  const { stayedIn, keep } = useOutings.getState();
  const next = stayIn(stayedIn, span, outingWorld(), neededAtHome);
  if (next !== stayedIn) keep(next);
}

/** Where one of them is at an absolute minute of the rota's (`rotaMinute`). */
export function whereIsMate(who: CharacterId, minute: number): MateWhereabouts {
  if (!playingAlone() || !outingWorld().cast.includes(who)) return AT_HOME;
  return mateWhereabouts(who, minute, outingWorld(), useOutings.getState().stayedIn);
}

/** The outing one of them is about to get up for, if he is. */
export function outingSoon(who: CharacterId, minute: number): Outing | null {
  if (!playingAlone()) return null;
  const { stayedIn } = useOutings.getState();
  const day = Math.floor(minute / CLOCK.minutesPerDay) + 1;
  return (
    outingsOn(day, outingWorld()).find(
      (outing) =>
        outing.who === who &&
        minute >= outing.leaves - OUTINGS.toTheDoor &&
        minute < outing.leaves &&
        !stayedIn.includes(outing.id),
    ) ?? null
  );
}

/** Whether the flat is still waiting for its milk, and it is the player's turn. */
export const milkIsOwed = (minute: number): boolean =>
  playingAlone() && milkOwed(minute, outingWorld(), useOutings.getState().stayedIn);
