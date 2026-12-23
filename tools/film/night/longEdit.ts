/**
 * The City Never Sleeps, three minutes: the order, the clock in the corner,
 * and what is heard. The words come along with their shots; what the Night
 * Owl tells over a shot of the first cut is laid on here.
 *
 * The music: the game's night theme under the city, quiet; the club's own
 * record from its door on, all of it at the drop; nothing at all on the last
 * platform; the theme again for the city at three and the walk home.
 */

import { SHOTS } from './long.ts';
import { pieces, type Cut, type FilmEdit } from '../edit.ts';
import { FPS, type SoundCue } from '../shot.ts';

const VOICE = 'assets/library/voiceover';
const bed = (file: string, gain: number): SoundCue => ({ t: 0, file, gain, bed: true });
const goingOn = (on: number, beds: readonly SoundCue[]): readonly SoundCue[] =>
  beds.map((one) => ({ ...one, t: -on }));
const at = (t: number, file: string, gain = 0): SoundCue => ({ t, file, gain });
const noise = (t: number, name: string, gain = -4): SoundCue => at(t, `${VOICE}/${name}.mp3`, gain);
/** Paws on a floor, one every `every` seconds between two moments. */
const steps = (
  kind: string,
  from: number,
  until: number,
  every: number,
  gain: number,
): readonly SoundCue[] =>
  Array.from({ length: Math.max(0, Math.floor((until - from) / every)) }, (_, i) =>
    at(from + i * every, `${kind}-${String((i % 3) + 1)}`, gain - (i % 2)),
  );

const RECORD: readonly SoundCue[] = [
  bed('club-deep-bass', -5),
  bed('club-deep-drums', -7),
  bed('club-deep-chords', -11),
  bed('club-deep-top', -13),
];
const AT_THE_ROPE: readonly SoundCue[] = [
  bed('tone-venue-music', -9),
  bed('tone-row-night', -15),
  bed('walla-out-sparse', -15),
];
const AT_THE_STEP: readonly SoundCue[] = [bed('tone-snow-hush', -8), bed('wind-light', -20)];
/** How long a shot runs, seconds. */
const endOf = (id: string): number => SHOTS.find((one) => one.id === id)?.seconds ?? 0;
const LEFT_BEHIND = { shot: 'last-train', at: 7.6 } as const;

const CUTS: readonly Cut[] = [
  {
    shot: 'hook-long',
    sounds: [
      ...RECORD,
      bed('walla-in-packed', -14),
      at(2.1, 'switch', 2),
      noise(2.5, 'boss-laugh', -8),
    ],
  },
  { shot: 'city-aerial', melt: 0.5, sounds: [bed('tone-night-city', -12), bed('wind-light', -16)] },
  { shot: 'who', sounds: [bed('tone-room', -14), noise(8.6, 'freeloader-munch', -8)] },
  {
    shot: 'plan-long',
    titles: [{ t: 0.3, until: 2.8, kind: 'place', text: '17:05', under: 'Number 14' }],
    /* They are gone by the sound of the door; he sleeps on. */
    sounds: [bed('tone-room', -14), at(endOf('plan-long') - 0.35, 'latch', -4)],
  },
  {
    shot: 'row-long',
    from: 0.3,
    /* The whole phone, as he holds it. */
    phoneOver: { shot: 'market', at: 0.3, high: 0.96 },
    sounds: [
      bed('tone-street', -10),
      bed('walla-out-busy', -15),
      ...steps('pad-stone', 0.4, 4.6, 0.32, -10),
    ],
  },
  {
    shot: 'bikes',
    from: 1.15,
    sounds: [
      bed('tone-street', -10),
      bed('bike-drive', -12),
      at(0.5, 'bus-bell', -12),
      at(1.9, 'bike-pass', -10),
    ],
  },
  {
    shot: 'market',
    titles: [{ t: 0.2, until: 2.2, kind: 'place', text: '17:50', under: 'Market Row' }],
    sounds: [
      bed('tone-market', -10),
      bed('walla-out-busy', -14),
      at(0.1, 'espresso-machine', -14),
      noise(2.0, 'freeloader-munch', -10),
    ],
  },
  {
    shot: 'mall-kitchens',
    sounds: [bed('tone-atrium', -12), bed('walla-in-busy', -12), at(1, 'wok-flame', -14)],
  },
  {
    shot: 'sample',
    titles: [{ t: 0.2, until: 2.2, kind: 'place', text: '18:15', under: 'Long Pull' }],
    sounds: [
      bed('tone-restaurant-kitchen', -13),
      bed('walla-in-busy', -14),
      noise(2.25, 'freeloader-munch', -5),
    ],
  },
  { shot: 'square-walk', sounds: [bed('tone-square-night', -10), bed('walla-out-sparse', -13)] },
  {
    shot: 'square-run',
    sounds: [
      bed('tone-square-night', -10),
      bed('walla-out-sparse', -14),
      ...steps('step-run', 2.2, 4.2, 0.17, -8),
    ],
  },
  {
    shot: 'station-front',
    sounds: [
      bed('tone-night-city', -13),
      at(0.4, 'radio/pa-chime', -12),
      at(2.4, 'train-run', -16),
    ],
  },
  {
    shot: 'tickets',
    titles: [{ t: 0.2, until: 2.2, kind: 'place', text: '19:12', under: 'Riverside Central' }],
    sounds: [
      bed('walla-in-busy', -13),
      bed('tone-atrium', -14),
      at(1.9, 'ticket-print', -6),
      at(endOf('tickets') - 3, 'gate-paddle', -4),
    ],
  },
  { shot: 'train-seat', sounds: [bed('train-cabin', -10), at(0.1, 'train-door-chime', -12)] },
  {
    shot: 'rink',
    titles: [{ t: 0.2, until: 2.2, kind: 'place', text: '20:40', under: 'The Green' }],
    sounds: [
      bed('tone-green-night', -8),
      bed('walla-out-sparse', -12),
      noise(2.1, 'gymbro-oof', -4),
      noise(2.7, 'boss-laugh', -8),
    ],
  },
  { shot: 'club-aerial', sounds: [bed('tone-square-night', -12), ...AT_THE_ROPE] },
  {
    shot: 'rope',
    titles: [{ t: 0.2, until: 2.4, kind: 'place', text: '22:10', under: 'The Deep End' }],
    sounds: [...AT_THE_ROPE, ...steps('pad-stone', 0.1, 2.4, 0.3, -10)],
  },
  { shot: 'rope-list', sounds: goingOn(2.95, AT_THE_ROPE) },
  { shot: 'drop', sounds: [at(0, 'door-open', -8), ...RECORD, bed('walla-in-packed', -11)] },
  {
    shot: 'dance-long',
    from: 0.3,
    sounds: [...RECORD, bed('walla-in-packed', -11), at(3.4, 'applause', -10)],
  },
  {
    shot: 'bar',
    sounds: [
      ...RECORD.map((one) => ({ ...one, gain: (one.gain ?? 0) - 5 })),
      bed('walla-in-packed', -13),
      at(0.1, 'glass', -8),
      at(2.6, 'till', -10),
    ],
  },
  {
    shot: 'photo',
    to: 2.45,
    sounds: [...RECORD, bed('walla-in-packed', -13), at(2.4, 'switch', 0)],
  },
  { shot: 'photo', from: 2.45, sounds: [bed('walla-in-packed', -20)] },
  {
    shot: 'unread-long',
    sounds: [
      bed('tone-room', -16),
      bed('fridge-hum', -24),
      at(0.3, 'phone-buzz', -4),
      at(1.1, 'phone-buzz', -4),
      at(1.9, 'phone-buzz', -4),
      noise(3.1, 'nightowl-snore', -6),
    ],
  },
  {
    shot: 'last-train',
    titles: [{ t: 0.2, until: 2.2, kind: 'place', text: '00:28', under: 'Last train' }],
    sounds: [
      bed('tone-night', -16),
      at(2.5, 'train-warning', -9),
      at(4.9, 'train-door-chime', -7),
      at(6.4, 'train-run', -9),
      noise(5.0, 'gymbro-oof', -5),
    ],
  },
  {
    /* The city by night, all of it, on the phone in his paw. */
    shot: 'map',
    from: 3.5,
    to: 5.3,
    phoneOver: { ...LEFT_BEHIND, high: [0.96, 1.06], middle: [0.5, 0.46] },
    sounds: [bed('tone-night', -16), at(0.05, 'tap-on', -10), at(1.3, 'tap-on', -10)],
  },
  {
    shot: 'map',
    from: 6.4,
    to: 9.2,
    phoneOver: { ...LEFT_BEHIND, high: 1.55, middle: [0.6, 0.66] },
    sounds: [bed('tone-night', -16), at(0.7, 'tap-on', -10), at(2, 'tap-on', -10)],
  },
  {
    shot: 'map',
    from: 10.6,
    to: 13.8,
    phoneOver: { ...LEFT_BEHIND, high: [1.55, 1.4], middle: [0.66, 0.42] },
    sounds: [
      bed('tone-night-city', -12),
      at(0.3, 'tap-on', -10),
      at(0.7, 'car-start', -10),
      bed('car-drive', -16),
    ],
  },
  {
    shot: 'let-in',
    sounds: [bed('tone-room', -15), at(0.05, 'knock', -6), at(0.3, 'front-door-knob', -6)],
  },
  {
    shot: 'bag-has-a-chair',
    titles: [{ t: 0.2, until: 2.2, kind: 'place', text: '00:58', under: 'Larkhill' }],
    sounds: [bed('tone-room', -15), noise(0.1, 'boss-laugh', -10)],
  },
  {
    shot: 'afters',
    from: 1.6,
    sounds: [bed('tone-room', -15), noise(0.2, 'boss-laugh', -5)],
  },
  { shot: 'airport-night', sounds: [bed('tone-runway', -9), at(0.2, 'radio/ATC-03', -16)] },
  {
    shot: 'ward',
    sounds: [bed('tone-night-city', -10), at(0.2, 'siren-far', -14), at(1.8, 'monitor-beep', -18)],
  },
  {
    shot: 'harbour',
    sounds: [bed('tone-lapping', -8), at(0.1, 'ferry-horn', -16), at(0.9, 'halyard-tick', -12)],
  },
  { shot: 'lampside', sounds: [bed('tone-lampside-night', -9), bed('walla-out-busy', -12)] },
  { shot: 'late-aerial', sounds: [bed('tone-row-night', -10), bed('tone-snow-hush', -12)] },
  {
    shot: 'no-taxis',
    from: 6.4,
    to: 9,
    phoneOver: { shot: 'afters', at: 4.6, high: [1.5, 1.7], middle: 0.65 },
    sounds: [bed('tone-room', -18), at(2.2, 'tap-on', -10)],
  },
  {
    shot: 'long-walk',
    to: 2.1,
    sounds: [
      bed('tone-snow-hush', -8),
      bed('wind-light', -16),
      ...steps('step-bare', 0.1, 2.0, 0.38, -8),
    ],
  },
  {
    shot: 'the-key',
    titles: [{ t: 0.15, until: 2.4, kind: 'place', text: '04:20', under: 'Number 14' }],
    sounds: AT_THE_STEP,
  },
  {
    shot: 'the-key-who',
    to: 4.4,
    sounds: goingOn(4.4, AT_THE_STEP),
  },
  { shot: 'quiet', sounds: [...AT_THE_STEP, noise(0.05, 'billpayer-sigh', -7)] },
  {
    shot: 'his-hours-long',
    sounds: [at(2.35, 'door-unlock', -2), at(2.85, 'door-open', -5), bed('tone-room', -16)],
  },
  {
    shot: 'the-gap',
    sounds: [
      at(0.05, 'switch', 0),
      bed('walla-in-packed', -18),
      ...RECORD.map((one) => ({ ...one, gain: (one.gain ?? 0) - 12 })),
    ],
  },
];

/** The second of the film a shot first comes in, and where the last piece ends. */
const LAID = pieces({
  name: '',
  shots: SHOTS,
  cuts: CUTS,
  music: [],
  end: { seconds: 0, line: '' },
});
const starts = (shot: string): number =>
  (LAID.list.find((one) => one.shot.id === shot)?.at ?? 0) / FPS;

export const EDIT: FilmEdit = {
  name: 'the-city-never-sleeps-long',
  shots: SHOTS,
  cuts: CUTS,
  music: [
    { file: 'synth:night', t: starts('city-aerial'), until: starts('club-aerial') + 2, gain: -9 },
    {
      file: 'synth:night',
      t: starts('ward'),
      until: starts('the-key') + 1.5,
      from: 20,
      gain: -8,
    },
    /* One slow tune under the quiet one, and out when the door opens. */
    { file: 'music-title', t: starts('quiet'), until: starts('his-hours-long') + 2.6, gain: -13 },
  ],
  end: {
    seconds: 4.7,
    line: 'Your flat. Your roommates. Your problem.',
    sounds: [
      at(0.15, 'keys', -6),
      { t: 0.7, file: `${VOICE}/N-28.mp3`, voice: true },
      ...RECORD.map((one) => ({ ...one, gain: (one.gain ?? 0) - 6 })),
    ],
  },
};
