/** Which card the flat's one slot carries: the house's goal, or the story. */

import { MEET_QUEST_ID, STORY_FIRST_MISSIONS } from '@roomate/content';

export interface Slot {
  /** A mission he has started. */
  readonly playing: boolean;
  /** A mission he could start now. */
  readonly offered: boolean;
  /** Missions finished. */
  readonly finished: number;
  /** The house's open quest, or null. */
  readonly questId: string | null;
}

export function whoHasTheSlot({ playing, offered, finished, questId }: Slot): 'story' | 'quest' {
  if (playing || questId === null) return 'story';
  /* He knows the household, and has not been told there is a story yet. */
  if (offered && finished < STORY_FIRST_MISSIONS && questId !== MEET_QUEST_ID) return 'story';
  return 'quest';
}
