import { CHAPTERS } from '@roomate/content';
import { missionById } from '@roomate/sim';
import { useStorySave } from '../../state/storySave.ts';

/** What the keeper says when this is what the mission in hand sent him for, or null. */
export function saidOver(itemId: string): string | null {
  const { active } = useStorySave.getState().story;
  if (active === null) return null;
  const mission = missionById(CHAPTERS, active.id);
  for (const one of mission?.objectives.slice(active.step) ?? []) {
    if (one.kind === 'buy' && one.items?.includes(itemId) === true) return one.said ?? null;
  }
  return null;
}
