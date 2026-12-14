/**
 * Story mode's writing: the chapters, their missions, and the names on the
 * lines. `docs/design/STORY-BIBLE.md` is where it was planned.
 */

import { getCharacter } from '../characters.js';
import type { Speaker } from './types.js';

export * from './types.js';
export * from './chapterOne.js';

/** The name printed over a line, or null for the player's own lines. */
export function speakerName(speaker: Speaker): string | null {
  switch (speaker) {
    case 'you':
      return null;
    case 'note':
      return 'The note';
    case 'keeper-pell':
      return 'Pell';
    case 'keeper-mirek':
      return 'Mirek';
    default:
      return getCharacter(speaker).name;
  }
}

/** Story mode's screen words. Twelve words or fewer each. */
export const STORY_COPY = {
  chapter: 'Chapter {number}',
  start: 'Story',
  startLine: 'Chapter {number}: {title}',
  continue: 'Continue',
  skip: 'Skip',
  next: 'Next',
  done: 'Done',
  objective: 'Objective',
  rewardPaid: '+{coins} to the Jar',
  rewardWaiting: 'Reward waiting. The Jar will take it shortly.',
  cannotAfford: 'Not enough coins in the Jar for that.',
  abandon: 'Leave it for now',
  missionDone: 'Mission done',
  chapterDone: 'Chapter {number} done',
  progress: '{done} of {total}',
  you: 'You',
} as const;
