/**
 * A roommate's bit for each real day: the reason the flat is different
 * tomorrow (`docs/design/first-15-minutes.md`). From the comedy library
 * (`docs/founder/COMEDY-LIBRARY.md`, numbers in `library`; 0 is the cast's own); `dailyGag` in
 * `packages/sim` picks one per house and day, never the same two days running.
 *
 * `line` is what the roommate says, twelve words or fewer; `face` is the
 * expression he says it with.
 */

import type { Expression } from '../face/expressions.js';

export interface DailyGag {
  readonly id: string;
  readonly library: number;
  readonly line: string;
  readonly face: Expression;
}

export const DAILY_GAGS: readonly DailyGag[] = [
  {
    id: 'fridge-taster',
    library: 1,
    line: 'I am only testing your food to make sure it is safe.',
    face: 'cheeky',
  },
  {
    id: 'fridge-investigator',
    library: 2,
    line: 'Just checking if anything new has appeared.',
    face: 'deadpan',
  },
  {
    id: 'last-slice',
    library: 3,
    line: 'We both saw it. Only one of us survives.',
    face: 'scheming',
  },
  {
    id: 'invisible-cleaner',
    library: 34,
    line: 'Done. The room is clean. Do not look left.',
    face: 'proud',
  },
  {
    id: 'pink-laundry',
    library: 35,
    line: 'The washing machine did this. I was framed.',
    face: 'nervous',
  },
  {
    id: 'missing-socks',
    library: 36,
    line: 'Somebody in this flat is a sock thief.',
    face: 'suspicious',
  },
  {
    id: 'nap-meeting',
    library: 0,
    line: 'Not asleep. Resting my eyes for the meeting.',
    face: 'yawn',
  },
  {
    id: 'gym-selfie',
    library: 0,
    line: 'One more photo, then the actual workout.',
    face: 'starstruck',
  },
];
