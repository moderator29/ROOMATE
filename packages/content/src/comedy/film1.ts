/**
 * Pitch film 1, "A Day in Flat 3B": a day in the flat played as the game,
 * on a phone held sideways, from the alarm to the sofa.
 *
 * Reels in order: the motto, the line-up, the 3am thief (`film1Night.ts`), the morning (`film1Morning.ts`), the ride to
 * the shop, the shop, the evening (`film1Evening.ts`), the title. The voice
 * script is `docs/pitch/VO-film1.md`.
 */

import type { PitchFilm } from './film.js';
import { FILM1_EVENING, FILM1_EVENING_SCRIPT } from './film1Evening.js';
import { FILM1_LINEUP, lineupSeconds } from './film1Lineup.js';
import { FILM1_MORNING, FILM1_MORNING_SCRIPT } from './film1Morning.js';
import {
  FILM1_NIGHT,
  FILM1_NIGHT_HOLD,
  FILM1_NIGHT_SCRIPT,
  FILM1_NIGHT_SECONDS,
} from './film1Night.js';

const MOTTO = 'Slow is smooth. Smooth is fast.';
const TWIST = 'But living with these raccoons is never smooth.';

export const FILM_1: PitchFilm = {
  id: 'film-1',
  title: 'A Day in Flat 3B',
  motto: `${MOTTO} ${TWIST}`,
  scenarios: [123, 37, 6, 34, 38, 57],
  reels: [
    { id: 'open', seconds: 5, card: { kind: 'open', lines: [MOTTO, TWIST] } },
    { id: 'lineup', seconds: lineupSeconds(FILM1_LINEUP), lineup: FILM1_LINEUP },
    {
      id: 'night',
      seconds: FILM1_NIGHT_SECONDS,
      set: 'flat',
      scene: FILM1_NIGHT,
      script: FILM1_NIGHT_SCRIPT,
      night: true,
      hold: FILM1_NIGHT_HOLD,
    },
    {
      id: 'morning',
      seconds: FILM1_MORNING.seconds,
      set: 'flat',
      scene: FILM1_MORNING,
      script: FILM1_MORNING_SCRIPT,
      night: false,
    },
    {
      id: 'evening',
      seconds: FILM1_EVENING.seconds,
      set: 'flat',
      scene: FILM1_EVENING,
      script: FILM1_EVENING_SCRIPT,
      night: true,
    },
    { id: 'close', seconds: 6, card: { kind: 'close', lines: [MOTTO, TWIST] } },
  ],
};
