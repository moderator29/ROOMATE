/**
 * The flat's table, built from the days that were actually played.
 *
 * Nothing here invents a rival. Every number comes out of the day recaps the
 * simulation wrote: the chores the player finished, the wage those chores
 * paid, how clean the flat was when each day turned, and whatever each
 * roommate was seen spending his day on. A roommate credited with a chore is
 * a roommate the recap saw tidying.
 *
 * Kept out of the screen so the rules are testable without a browser.
 */

import {
  CHARACTERS,
  GOAL_LABEL,
  MATE_CHORES_PER_TIDY_DAY,
  PURSE,
  ROOMMATES,
  emptyStanding,
  rankStandings,
  type RankedStanding,
  type StandingEntry,
  type StandingInput,
} from '@roomate/content';
import { useDayRecap, type DaySummary } from './dayRecap.ts';
import { useProfile, type PlayerStats } from './profile.ts';

export interface HouseholdTable {
  /** Best first, the player's own row among them. */
  readonly rows: readonly RankedStanding[];
  /** The player's row, which is always in the table. */
  readonly you: RankedStanding;
  /** How many finished days the table was built from. */
  readonly days: number;
}

/** The mean of some numbers, or zero when there are none. */
function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * How clean the flat was left, averaged over the days played. It is the same
 * figure for everybody who lives here, because it is one flat: the criterion
 * rewards the household, and only the chores and the wage separate them.
 */
function flatTidiness(history: readonly DaySummary[]): number {
  return Math.round(mean(history.map((day) => day.cleanliness)));
}

/** The player's own four counts. */
export function playerStanding(
  history: readonly DaySummary[],
  stats: PlayerStats,
): StandingInput {
  return {
    choresDone: stats.choresDone,
    coinsEarned: history.reduce((sum, day) => sum + day.purseEarned, 0),
    daysSurvived: stats.daysSurvived,
    tidiness: flatTidiness(history),
  };
}

/** One roommate's counts, from the days the recap saw him in. */
export function mateStanding(mateId: string, history: readonly DaySummary[]): StandingInput {
  const seen = history.filter((day) => day.mates.some((mate) => mate.id === mateId));
  if (seen.length === 0) return emptyStanding();
  const tidyDays = seen.filter((day) =>
    day.mates.some((mate) => mate.id === mateId && mate.doing === GOAL_LABEL.tidy),
  ).length;
  const chores = tidyDays * MATE_CHORES_PER_TIDY_DAY;
  return {
    choresDone: chores,
    coinsEarned: chores * PURSE.choreWage,
    daysSurvived: seen.length,
    tidiness: flatTidiness(seen),
  };
}

/** What to call the player when they have not typed a name yet. */
export interface TablePlayer {
  readonly name: string;
  readonly characterId: StandingEntry['id'];
  readonly stats: PlayerStats;
}

/** The whole flat, ranked: the player and the three who live here. */
export function householdTable(
  history: readonly DaySummary[],
  player: TablePlayer,
): HouseholdTable {
  const entries: StandingEntry[] = [
    {
      id: player.characterId,
      name: player.name,
      you: true,
      input: playerStanding(history, player.stats),
    },
  ];
  for (const mate of ROOMMATES) {
    // The player is one of the four raccoons in the flat, so the roommate he
    // picked is him: showing that row twice would be a rival made of nothing.
    if (mate.id === player.characterId) continue;
    const character = CHARACTERS.find((candidate) => candidate.id === mate.id);
    entries.push({
      id: mate.id,
      name: character?.name ?? mate.id,
      you: false,
      input: mateStanding(mate.id, history),
    });
  }
  const rows = rankStandings(entries);
  const you = rows.find((row) => row.you);
  if (you === undefined) throw new Error('The player is always in the flat table.');
  return { rows, you, days: history.length };
}

/** The table, live, for a screen. */
export function useHouseholdTable(name: string): HouseholdTable {
  const history = useDayRecap((s) => s.history);
  const characterId = useProfile((s) => s.characterId);
  const stats = useProfile((s) => s.stats);
  return householdTable(history, { name, characterId, stats });
}
