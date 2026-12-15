/**
 * Film 1's opening line-up: the raccoons walk out of a lit tunnel one by
 * one, the way a team does before a match on television. Each stops on his
 * mark under the spot, strikes his pose, says his line, and his card comes
 * up in the corner. Then the rest of the roster in quick cuts.
 */

import type { CharacterId } from '../characters.js';
import type { CharacterClip } from '../clips/authored.js';
import type { Expression } from '../face/expressions.js';

export interface LineupEntry {
  readonly id: CharacterId;
  /** His pose once he is on the mark, and the face he pulls. */
  readonly pose: CharacterClip;
  readonly fallback?: CharacterClip;
  readonly expression: Expression;
  /** The line he says to the camera. */
  readonly line: string;
}

export interface LineupDef {
  /** Seconds each of the five has: the walk out, the pose, the line. */
  readonly perStar: number;
  /** Seconds into his turn he reaches the mark. */
  readonly arrives: number;
  readonly stars: readonly LineupEntry[];
  /** The rest of the roster, a quick cut each. */
  readonly roster: readonly CharacterId[];
  readonly perRoster: number;
  /** The broadcast bug in the corner. */
  readonly bug: string;
}

export const FILM1_LINEUP: LineupDef = {
  perStar: 5.8,
  arrives: 2.6,
  stars: [
    {
      id: 'freeloader',
      pose: 'shrug',
      expression: 'smug',
      line: 'Rent? I thought that was optional.',
    },
    {
      id: 'gymbro',
      pose: 'hands-hips',
      expression: 'smug',
      line: 'I count protein. Not rent.',
    },
    {
      id: 'billpayer',
      pose: 'argue-point',
      expression: 'frustrated',
      line: 'You owe me four coins. Since March.',
    },
    {
      id: 'boss',
      pose: 'cheer',
      expression: 'happy',
      line: 'Family meeting! Everyone! Now!',
    },
    {
      id: 'nightowl',
      pose: 'wave',
      fallback: 'talk',
      expression: 'sleepy',
      line: "I'm not late. I'm early for tomorrow.",
    },
  ],
  roster: [
    'bosslady',
    'cryptodegen',
    'influencer',
    'musician',
    'student',
    'techbro',
    'rider',
    'landlord',
  ],
  perRoster: 0.62,
  bug: 'Flat 3B line-up',
};

/** The line-up's length, seconds. */
export function lineupSeconds(lineup: LineupDef): number {
  return lineup.stars.length * lineup.perStar + lineup.roster.length * lineup.perRoster + 0.6;
}
