/**
 * Meet the Roommates for the film tools (`tools/film/still.ts`,
 * `docs/films/meet-the-roommates/shots.md`). Every staged shot is one take on
 * one page, so a list of stills costs one load; the run-up is the tool's.
 */

import { DOOR_KNOCK_RAPS, MEET_SHOTS } from '../../packages/content/src/index.ts';
import type { FilmShot, SoundCue } from '../film/shot.ts';

const VOICES = 'assets/library/voiceover';
const FPS = 24;

const voice = (file: string): string => `${VOICES}/${file}.mp3`;
/** The room under a shot. */
const room = (file: string, gain = -16): SoundCue => ({ t: 0, file, gain, bed: true });
/** Feet on boards, one after the other. */
const steps = (from: number, count: number, every: number, gain = -12): SoundCue[] =>
  Array.from({ length: count }, (_, i) => ({
    t: from + i * every,
    file: `step-bare-${String((i % 3) + 1)}`,
    gain,
  }));
/** Several people finding something funny, none of them in time with another. */
const laughter = (from: number, gain = -8): SoundCue[] => [
  { t: from, file: voice('boss-laugh'), gain },
  { t: from + 0.35, file: 'neighbour-laugh', gain: gain - 2 },
  { t: from + 1.6, file: 'neighbour-laugh', gain: gain - 5 },
];

/** What is heard in each shot besides the voices, seconds into the shot. */
const SOUNDS: Readonly<Record<string, readonly SoundCue[]>> = {
  morning: [room('tone-kitchen'), { t: 0.05, file: voice('freeloader-munch'), gain: -2 }],
  box: [room('tone-kitchen')],
  boss: [room('tone-kitchen'), ...steps(0.1, 4, 0.36)],
  /* His sigh is a voice of the shot already. */
  billpayer: [room('tone-kitchen'), { t: 0.05, file: 'scrub', gain: -18 }],
  /* Nothing under her: the music has stopped too. */
  bosslady: [{ t: 0.05, file: 'latch', gain: -6 }, ...steps(0.2, 4, 0.32, -6)],
  row: [
    { t: 0.5, file: 'clock-tick', gain: -8 },
    { t: 1.5, file: 'clock-tick', gain: -8 },
  ],
  freeloader: [room('tone-room')],
  knock: [
    room('tone-next-door', -20),
    { t: 0.05 + DOOR_KNOCK_RAPS.soundAt, file: 'knock', gain: -3 },
  ],
  nightowl: [room('tone-room')],
  fridge: [
    room('tone-room'),
    { t: 0.45, file: 'fridge-open', gain: -8 },
    { t: 1.6, file: voice('freeloader-munch'), gain: -10 },
  ],
  fire: [room('tone-larkhill-day', -18)],
  protein: [room('tone-larkhill-day', -18)],
  six: [
    room('walla-in-sparse', -20),
    ...laughter(0),
    { t: 2.4, file: voice('freeloader-munch'), gain: -6 },
  ],
  home: [room('tone-next-door', -20), ...steps(0, 5, 0.3, -9), { t: 0.9, file: 'keys', gain: -6 }],
  laughing: [
    room('walla-in-sparse', -18),
    { t: 0, file: 'door-open', gain: -8 },
    ...laughter(0.1, -6),
    ...laughter(2.6, -9),
  ],
  hug: [room('tone-room'), { t: 2.2, file: 'cloth', gain: -8 }],
  chairs: [room('tone-room'), ...laughter(0.4, -12)],
  untouched: [room('fridge-hum', -14), { t: 0.6, file: 'creak', gain: -8 }],
};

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
    sounds: [...voices, ...(SOUNDS[shot.id] ?? [])],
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
    query: 'play&debug=1&hour=8&comedy=missing-milk',
    seconds: 5,
    /* The question comes twelve seconds after the flat opens: 2.5 s for the harness, 9.5 s of scene. */
    lead: 12.5,
    /* He is asked about it himself: we are the one with the crumbs. */
    player: { id: 'freeloader' },
    /* From over the dining chairs, them on the left and the card on the right. */
    move: {
      kind: 'keys',
      keys: [
        { t: 0, pos: [7.2, 1.9, 4.6], look: [4.2, 0.65, 1.4] },
        { t: 5, pos: [6.9, 1.85, 4.45], look: [4.2, 0.65, 1.4] },
      ],
    },
    hands: [{ kind: 'tap', t: 1.5, on: id('comedy-answer-blame') }],
  },
  {
    id: 'map',
    stage: 'play',
    page: 'index.html',
    query: 'at=home-kerb&debug=1#map',
    player: { id: 'billpayer' },
    seconds: 5.5,
    /* The district, the house in it, and off. */
    hands: [
      { kind: 'tap', t: 0.6, on: id('mark-mainland/riverside/larkhill') },
      { kind: 'tap', t: 1.8, on: `${id('panel-inside')} button` },
      { kind: 'tap', t: 3.1, on: id('panel-go') },
    ],
  },
];

/** Shot by shot as the cut runs, the played ones where they fall. */
export const SHOTS: readonly FilmShot[] = STAGED.flatMap((shot) =>
  shot.id === 'freeloader' ? [shot, ...PLAYED] : [shot],
);
