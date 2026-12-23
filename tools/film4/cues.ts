/**
 * What is heard and read in each shot of The World (`docs/films/world/shots.md`).
 * The Boss's words are film captions; nothing here is drawn as a message in
 * the game's phone. Every sound is the game's own; the two voices are takes
 * the library already has.
 */

import type { Caption, SoundCue } from '../film/shot.ts';

export interface Cues {
  readonly captions?: readonly Caption[];
  readonly sounds: readonly SoundCue[];
}

const VOICE = 'assets/library/voiceover';

const boss = (t: number, until: number, text: string): Caption => ({ t, until, who: 'boss', text });
const him = (t: number, until: number, text: string): Caption => ({
  t,
  until,
  who: 'freeloader',
  text,
});
const bed = (file: string, gain = -14): SoundCue => ({ t: 0, file, gain, bed: true });
const at = (t: number, file: string, gain = -8): SoundCue => ({ t, file, gain });
/** Steps in snow or on boards, one every `every` seconds. */
const steps = (file: string, from: number, until: number, every: number, gain = -16): SoundCue[] =>
  Array.from({ length: Math.floor((until - from) / every) + 1 }, (_, i) =>
    at(from + i * every, `${file}-${String((i % 3) + 1)}`, gain),
  );

const NEARLY = 'Nearly there.';

export const CUES: Readonly<Record<string, Cues>> = {
  ridge: {
    captions: [boss(0.2, 1.8, 'We are one chair short.'), him(2.7, 4, NEARLY)],
    sounds: [
      bed('tone-street'),
      bed('walla-out-sparse', -20),
      ...steps('step-slipper', 0.1, 3.9, 0.48),
    ],
  },
  'map-day': { sounds: [bed('wind-light', -22), at(1.5, 'page-turn', -12)] },
  'map-ride': { sounds: [bed('wind-light', -22), at(3.1, 'car-pull-away', -12)] },
  tub: {
    sounds: [
      bed('wind-light', -16),
      at(0.3, 'glide-whirr', -14),
      ...steps('pad-board', 0.2, 3.3, 0.46),
    ],
  },
  queue: {
    sounds: [
      bed('wind-light', -16),
      bed('tone-garden', -22),
      { t: 0.4, file: `${VOICE}/F1-42.mp3`, gain: -4, voice: true },
    ],
    captions: [him(0.4, 3.8, 'Five more minutes. Or days.')],
  },
  biscuit: { sounds: [bed('tone-cafe'), bed('kettle', -20), at(0.9, 'glass', -14)] },
  platform: {
    sounds: [
      bed('walla-in-busy', -16),
      at(0.2, 'train-brakes', -16),
      at(2.6, 'train-door-chime', -12),
    ],
  },
  'taken-wide': { sounds: [bed('train-cabin'), bed('walla-in-sparse', -20)] },
  taken: {
    captions: [boss(0.3, 1.8, 'What is keeping you?'), him(2.4, 4, NEARLY)],
    sounds: [bed('train-cabin'), bed('walla-in-sparse', -20)],
  },
  escalator: { sounds: [bed('tone-atrium'), bed('escalator-hum', -18), bed('walla-in-busy', -20)] },
  'map-train': {
    captions: [boss(0.2, 2.2, 'It is 130 metres.')],
    sounds: [
      bed('wind-light', -22),
      at(0.7, 'page-turn', -14),
      at(1.7, 'page-turn', -14),
      at(3.9, 'train-run', -22),
    ],
  },
  gate: {
    sounds: [bed('tone-atrium', -18), bed('walla-in-busy', -18), at(0.6, 'call-chime', -14)],
  },
  belted: {
    captions: [him(0.4, 3.2, 'The armrest is mine. I sat on it first.')],
    sounds: [
      bed('train-cabin', -18),
      { t: 0.4, file: `${VOICE}/F3-25.mp3`, gain: -5, voice: true },
    ],
  },
  sunset: {
    captions: [boss(1.2, 2.8, 'WHERE ARE YOU?'), him(3.5, 5, NEARLY)],
    sounds: [bed('tone-waves', -10), at(1.1, 'phone-buzz', -14), at(0.3, 'gulls', -20)],
  },
  lane: { sounds: [bed('tone-larkhill-night', -14), at(0.9, 'dog-1', -24)] },
  glasshouse: {
    sounds: [bed('tone-room', -18), bed('walla-in-sparse', -20), at(1.4, 'neighbour-laugh', -18)],
  },
  supper: {
    captions: [boss(0.2, 1.6, 'Dinner is on the table.'), him(1.8, 3.2, NEARLY)],
    sounds: [bed('walla-in-packed', -18), at(0.4, 'clatter', -20), at(1.9, 'glass', -16)],
  },
  'map-night': {
    sounds: [
      bed('tone-night-city', -18),
      bed('club-deep-bass', -20),
      at(0.7, 'page-turn', -14),
      at(2.8, 'page-turn', -16),
    ],
  },
  'dance-floor': {
    sounds: [bed('club-deep-drums', -8), bed('club-deep-bass', -8), bed('walla-in-packed', -18)],
  },
  'row-night': {
    sounds: [bed('tone-snow-hush', -20), ...steps('step-slipper', 0.2, 2.8, 0.5, -20)],
  },
  hush: {
    sounds: [
      bed('tone-room', -18),
      bed('clock-tick', -18),
      ...steps('pad-board', 0.2, 3.2, 0.62, -22),
    ],
  },
  down: { sounds: [bed('tone-room', -18), bed('clock-tick', -18), at(1.72, 'creak', -8)] },
  sits: {
    captions: [boss(1.1, 2.5, 'Where is the chair?'), him(2.9, 4.6, NEARLY)],
    sounds: [
      bed('tone-room', -18),
      bed('clock-tick', -18),
      at(0.95, 'sit', -10),
      at(1, 'phone-buzz', -12),
      at(2.6, 'typing', -18),
    ],
  },
};
