/**
 * Who you live with, and where you stand with each of them.
 *
 * Built from the day recaps the simulation wrote: the days each roommate was
 * seen in, the chores finished on those days, how clean the flat was left,
 * and the snacks the player has taken that were not his. No bond is invented
 * and none of it is random — a fresh save reads as civil, because moving in
 * is not an insult.
 *
 * The list is data, not three hardcoded raccoons: a neighbour from the
 * landing joins it by being appended with `kind: 'neighbour'`.
 */

import {
  CHARACTERS,
  ROOMMATES,
  bandFor,
  bondScore,
  BOND_FOCUS,
  strongestGoal,
  type CharacterId,
  type Folk,
} from '@roomate/content';
import { startingRoommates } from '../game/household.ts';
import { useGameStore } from '../game/store.ts';
import { useDayRecap, type DaySummary } from './dayRecap.ts';
import { useProfile, type PlayerStats } from './profile.ts';
import { useJar } from './jar.ts';
import { askAnswers, type MoneyRequest } from '@roomate/sim';

/** The days a given roommate was seen in, newest first. */
function daysWith(mateId: CharacterId, history: readonly DaySummary[]): readonly DaySummary[] {
  return history.filter((day) => day.mates.some((mate) => mate.id === mateId));
}

function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Who shares the flat: the cast the flat is running with when one is live
 * (online, that is whoever actually moved in), else the cast it is built
 * from (`startingRoommates`, as many as Flat 3B sleeps). Friends names only
 * these, never every roommate the game knows (Lane F, wave 90).
 */
export function flatCast(
  live: readonly { readonly id: CharacterId }[],
  playerId: CharacterId,
): readonly CharacterId[] {
  const source = live.length > 0 ? live : startingRoommates(playerId);
  return source.map((mate) => mate.id).filter((id) => id !== playerId);
}

/** The flat's people, warmest first, with the bond each one holds. */
export function household(
  history: readonly DaySummary[],
  stats: PlayerStats,
  playerId: CharacterId,
  cast: readonly CharacterId[] = flatCast([], playerId),
  requests: readonly MoneyRequest[] = [],
): readonly Folk[] {
  const folk: Folk[] = [];
  for (const mate of ROOMMATES) {
    // The raccoon the player chose is the player. He cannot be his own friend.
    if (mate.id === playerId || !cast.includes(mate.id)) continue;
    const character = CHARACTERS.find((candidate) => candidate.id === mate.id);
    const days = daysWith(mate.id, history);
    const answered = askAnswers(requests, mate.id);
    const bond = bondScore({
      kind: 'roommate',
      daysShared: days.length,
      choresDone: days.reduce((sum, day) => sum + day.choresDone, 0),
      cleanliness: Math.round(mean(days.map((day) => day.cleanliness))),
      tidiness: mate.tidiness,
      snacksStolen: stats.snacksStolen,
      asksPaid: answered.paid,
      asksTurnedDown: answered.turnedDown,
    });
    folk.push({
      id: mate.id,
      kind: 'roommate',
      name: character?.name ?? mate.id,
      tagline: character?.tagline ?? '',
      bond,
      band: bandFor(bond),
      focus: BOND_FOCUS[strongestGoal(mate.weights)],
      daysShared: days.length,
    });
  }
  folk.sort((a, b) => b.bond - a.bond);
  return folk;
}

/** The flat's people, live, for a screen. */
export function useHousehold(): readonly Folk[] {
  const history = useDayRecap((s) => s.history);
  const stats = useProfile((s) => s.stats);
  const characterId = useProfile((s) => s.characterId);
  const live = useGameStore((s) => s.roommates);
  const requests = useJar((s) => s.requests);
  return household(history, stats, characterId, flatCast(live, characterId), requests);
}
