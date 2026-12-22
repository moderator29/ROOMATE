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
export const SHOTS: readonly FilmShot[] = MEET_SHOTS.map((shot) => {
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
