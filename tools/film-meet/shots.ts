/**
 * Meet the Roommates for the film tools (`tools/film/still.ts`,
 * `docs/films/meet-the-roommates/shots.md`). Every staged shot is one take on
 * one page, so a list of stills costs one load; the run-up is the tool's.
 */

import { MEET_SHOTS } from '../../packages/content/src/index.ts';
import type { FilmShot, SoundCue } from '../film/shot.ts';

const VOICES = 'assets/library/voiceover';
const FPS = 24;

let at = 0;
const STAGED: readonly FilmShot[] = MEET_SHOTS.map((shot) => {
  const from = at + shot.lead;
  at += Math.round(shot.scene.seconds * FPS) / FPS;
  const voices = shot.voices.map(({ id, at: t }): SoundCue => ({
    t: t - shot.lead,
    file: `${VOICES}/${id}.mp3`,
    voice: true,
  }));
  return {
    id: shot.id,
    stage: 'set',
    page: 'meet.html',
    query: 'film=meet',
    from,
    seconds: shot.scene.seconds - shot.lead,
    lead: shot.lead,
    sounds: voices,
    captions: shot.scene.lines.map(({ who, from: start, to, text }) => ({
      t: start - shot.lead,
      until: to - shot.lead,
      who,
      text,
    })),
  };
});

const id = (name: string): string => `[data-testid="${name}"]`;

/** Real play: the game's own question over breakfast, then the city map to a friend's home. */
const PLAYED: readonly FilmShot[] = [
  {
    id: 'question',
    stage: 'play',
    page: 'index.html',
    query: 'play&debug=1&hour=8&comedy=missing-milk&pace=3',
    seconds: 9,
    lead: 4,
    hands: [{ kind: 'tap', t: 5.6, on: id('comedy-answer-blame') }],
  },
  {
    id: 'map',
    stage: 'play',
    page: 'index.html',
    query: 'at=home-kerb&debug=1&hour=9#map',
    seconds: 5,
    hands: [
      { kind: 'tap', t: 0.9, on: id('mark-mainland/riverside/larkhill') },
      { kind: 'tap', t: 2.2, on: id('row-mainland/riverside/larkhill/fern-close/glasshouse') },
      { kind: 'tap', t: 3.6, on: id('panel-go') },
    ],
  },
];

/** Shot by shot as the cut runs, the played ones where they fall. */
export const SHOTS: readonly FilmShot[] = STAGED.flatMap((shot) =>
  shot.id === 'freeloader' ? [shot, ...PLAYED] : [shot],
);
