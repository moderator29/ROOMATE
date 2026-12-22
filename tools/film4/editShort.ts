/** "Nearly there" in about 45 seconds: the ten shots that stand alone. */

import type { FilmEdit } from '../film/edit.ts';
import { END, PIECES } from './edit.ts';
import { SHOTS } from './shots/index.ts';

export const EDIT: FilmEdit = {
  name: 'the-world-short',
  shots: SHOTS,
  cuts: [
    PIECES.ridge,
    { ...PIECES['map-day'], to: 4.4 },
    { ...PIECES.queue, titles: PIECES.tub.titles },
    PIECES.platform,
    PIECES.taken,
    PIECES.escalator,
    PIECES.sunset,
    PIECES.supper,
    PIECES['dance-floor'],
    { ...PIECES.sits, titles: PIECES.hush.titles },
  ],
  music: [],
  end: END,
};
