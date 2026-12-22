/**
 * Story mode's writing: the chapters, their missions, and the names on the
 * lines. `docs/design/STORY-BIBLE.md` is where it was planned.
 */

import { getCharacter } from '../characters.js';
import type { Speaker } from './types.js';

export * from './types.js';
export * from './chapterOne.js';
export * from './cinema.js';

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
  kicker: 'Story',
  chapter: 'Chapter {number}',
  play: 'Play',
  resume: 'Carry on',
  skip: 'Skip',
  skipScene: 'Skip scene',
  skipHold: 'Skip. Hold to skip the scene',
  next: 'Next',
  done: 'Done',
  close: 'Not yet',
  pays: 'Pays into the Jar',
  waitHours: 'Picks up at {time}',
  rewardPaid: '+{coins} to the Jar',
  rewardWaiting: 'Reward waiting. The Jar will take it shortly.',
  cannotAfford: 'Not enough coins in the Jar for that.',
  costs: '{coins}',
  abandon: 'Leave it for now',
  showWay: 'Show me the way',
  hideWay: 'I know the way',
  noWay: 'No way there from here. Try the map.',
  letGo: 'Nobody had breakfast. It was noted.',
  abandoned: 'Left for now. It waits where it started.',
  missionDone: 'Mission done',
  chapterDone: 'Chapter {number} done',
  progress: '{done} of {total}',
  trailNote: 'Story: {title}',
  aria: 'Story: {title}. {objective}',
  tapOn: 'Tap to carry on',
  you: 'You',
} as const;

/** Fill a story line's `{placeholders}`. */
export function storyLine(
  key: keyof typeof STORY_COPY,
  values: Readonly<Record<string, string | number>> = {},
): string {
  return STORY_COPY[key].replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name];
    return value === undefined ? whole : String(value);
  });
}

/**
 * How close to a place on the street counts as having got there, in metres.
 *
 * Measured from the spot a journey to that place would put the raccoon down
 * — a shop's doorstep, the middle of the square — so walking there and
 * travelling there end the same objective at the same spot.
 */
export const STORY_ARRIVE_M = 6;

/** How often the street is asked whether the raccoon has got there, in ms. */
export const STORY_ARRIVE_POLL_MS = 250;

/** How long Skip is held to take the whole scene rather than one line. */
export const STORY_SKIP_HOLD_MS = 550;
