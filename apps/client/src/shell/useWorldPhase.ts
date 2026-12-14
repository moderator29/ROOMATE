import { clockPhase } from '@roomate/sim';
import type { DayPhase } from '@roomate/content';
import { useGameStore } from '../game/store.ts';
import { readFlatSave } from '../state/flatSave.ts';

/**
 * The hour of the world behind a sheet, as a day phase.
 *
 * The running flat's clock when one has been stepped this session; the
 * saved flat's clock when the player has been in before; morning for a
 * brand new player, which is when the game starts. Never invented.
 */
export function useWorldPhase(): DayPhase {
  const live = useGameStore((s) => (s.roommates.length > 0 ? s.clock : null));
  if (live !== null) return clockPhase(live);
  const saved = readFlatSave();
  return saved === null ? 'morning' : clockPhase(saved.clock);
}
