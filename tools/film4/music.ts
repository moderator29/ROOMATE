/**
 * The World's music: the game's own cue for each part of the city, laid
 * from one shot to another. It stops where he sits by the sea, the club
 * brings its own, and he sits down in the sleeping flat to none at all; the
 * first tune comes back as the lens leaves by the window.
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

/** Every tune comes out about as loud as the next: they are not recorded so. */
const CUES: readonly Cue[] = [
  { file: 'story-cue-market-row', from: 'descent-hold', upTo: 'market-row', gain: 2 },
  { file: 'story-cue-old-lanes', from: 'market-row', upTo: 'reception', gain: 2 },
  { file: 'music-title', from: 'reception', upTo: 'up-row', gain: 1 },
  { file: 'story-cue-market-row', from: 'up-row', upTo: 'green-above', gain: 2 },
  { file: 'story-cue-the-green', from: 'green-above', upTo: 'junction', gain: 6 },
  { file: 'story-cue-tower-quay', from: 'junction', upTo: 'mall-entrance', gain: -1 },
  { file: 'music-play', from: 'mall-entrance', upTo: 'station-above', gain: 2 },
  { file: 'story-cue-old-lanes', from: 'station-above', upTo: 'airport-aerial', gain: 2 },
  { file: 'story-cue-tower-quay', from: 'airport-aerial', upTo: 'passport', gain: -1 },
  { file: 'story-cue-hillcrest', from: 'passport', upTo: 'business', gain: 2 },
  { file: 'story-cue-larkhill', from: 'coast-above', upTo: 'sunset', gain: 5 },
  { file: 'story-cue-larkhill', from: 'larkhill-above', upTo: 'map-night', gain: 5 },
  { file: 'story-cue-lampside', from: 'map-night', upTo: 'club', gain: 1 },
  { file: 'music-title', from: 'late', upTo: 'flat-out', gain: -4 },
  { file: 'story-cue-market-row', from: 'flat-out', upTo: null, gain: 4 },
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
  /* A cut without a shot that is still to be drawn: its tune waits for the next one there is. */
  const order = SHOTS.map(({ id }) => id);
  const at = (id: string): number => {
    const from = order.indexOf(id);
    if (from < 0) throw new Error(`The music waits for ${id}, which is not in the film`);
    const piece = list.find(({ cut }) => order.indexOf(cut.shot) >= from);
    return (piece?.at ?? end) / 24;
  };
  return CUES.map(({ file, from, upTo, late = 0, gain = 0 }) => ({
    file,
    t: at(from) + late,
    until: upTo === null ? end / 24 + endSeconds : at(upTo),
    gain,
  })).filter(({ t, until }) => until > t);
}
