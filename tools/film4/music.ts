/**
 * The World's music: the game's own cue for each part of the city, laid
 * from one shot to another. It stops where he sits by the sea, the club
 * brings its own, and the flat is asleep; the first tune comes back with
 * his last lie.
 */

import type { Cut, FilmEdit } from '../film/edit.ts';
import { pieces } from '../film/edit.ts';
import { SHOTS } from './shots/index.ts';

/** From the start of one shot, up to the start of another. */
interface Cue {
  readonly file: string;
  readonly from: string;
  readonly upTo: string | null;
  /** Seconds into the first shot it starts. */
  readonly late?: number;
  readonly gain?: number;
}

const CUES: readonly Cue[] = [
  { file: 'story-cue-market-row', from: 'ridge', upTo: 'queue', gain: -7 },
  { file: 'story-cue-the-green', from: 'queue', upTo: 'platform', gain: -5 },
  { file: 'story-cue-tower-quay', from: 'platform', upTo: 'sunset', gain: -11 },
  { file: 'story-cue-larkhill', from: 'supper', upTo: 'dance-floor', gain: -7 },
  { file: 'story-cue-market-row', from: 'sits', upTo: null, late: 2.7, gain: -6 },
];

/** The cues at their moments in this cut. */
export function musicFor(cuts: readonly Cut[], endSeconds: number): FilmEdit['music'] {
  const { list, end } = pieces({
    name: 'music',
    shots: SHOTS,
    cuts,
    music: [],
    end: { seconds: endSeconds, line: '' },
  });
  const at = (id: string): number => {
    const piece = list.find(({ cut }) => cut.shot === id);
    if (piece === undefined) throw new Error(`The music waits for ${id}, which is not in the cut`);
    return piece.at / 24;
  };
  return CUES.map(({ file, from, upTo, late = 0, gain = 0 }) => ({
    file,
    t: at(from) + late,
    until: upTo === null ? end / 24 + endSeconds : at(upTo),
    gain,
  }));
}
