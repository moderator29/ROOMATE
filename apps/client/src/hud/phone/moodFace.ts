import type { CharacterId } from '@roomate/content';
import type { AgentView, Roommate } from '../../game/store.ts';
import type { MoodFace } from '../../ui/index.ts';
import { castPresence } from './contacts.ts';

/**
 * The face a roommate wears on his row: what his body wants first, then how
 * he feels about you. Undefined is his own face, the one he was made with.
 */
export function moodFace(
  mate: Pick<Roommate, 'doing' | 'mark'>,
  goal: AgentView['goal'] | null,
): MoodFace | undefined {
  if (castPresence(mate.doing) === 'asleep') return 'asleep';
  if (mate.mark === 'zzz') return 'sleepy';
  if (goal === 'eat') return 'hungry';
  if (mate.mark === 'alert') return 'frustrated';
  if (mate.mark === 'heart') return 'happy';
  return undefined;
}
