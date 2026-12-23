/**
 * The City Never Sleeps, first cut (`docs/films/night/shots.md`): the order,
 * the clock in the corner, and what is heard. Every voice is a take the
 * library already holds, and comes along with its shot.
 *
 * The music is one idea: the club's own record. It is cut dead by the flash
 * at the start, comes muffled through the club's door, lands when the door
 * opens, and is gone from the photo on. After that the night is quiet, until
 * the one who slept puts it on again.
 */

import type { FilmEdit } from '../edit.ts';
import type { SoundCue } from '../shot.ts';
import { SHOTS } from './shots.ts';

const VOICE = 'assets/library/voiceover';
const bed = (file: string, gain: number): SoundCue => ({ t: 0, file, gain, bed: true });
/** The same bed going on over a cut inside one place, `on` seconds into it. */
const goingOn = (on: number, beds: readonly SoundCue[]): readonly SoundCue[] =>
  beds.map((one) => ({ ...one, t: -on }));
const at = (t: number, file: string, gain = 0): SoundCue => ({ t, file, gain });
/** A sound a raccoon makes that is not a line: no caption, no ducking. */
const noise = (t: number, name: string, gain = -4): SoundCue => at(t, `${VOICE}/${name}.mp3`, gain);

/** The club's record, all four parts of it. */
const RECORD: readonly SoundCue[] = [
  bed('club-deep-bass', -5),
  bed('club-deep-drums', -7),
  bed('club-deep-chords', -11),
  bed('club-deep-top', -13),
];

/** The record through a shut door, the street, and those who are not in yet. */
const AT_THE_ROPE: readonly SoundCue[] = [
  bed('tone-venue-music', -9),
  bed('tone-row-night', -15),
  bed('walla-out-sparse', -15),
];
const AT_THE_STEP: readonly SoundCue[] = [bed('tone-snow-hush', -10)];

/** What stands behind his phone: the platform, and nobody on it but him. */
const LEFT_BEHIND = { shot: 'last-train', at: 7.6 } as const;

export const EDIT: FilmEdit = {
  name: 'the-city-never-sleeps',
  shots: SHOTS,
  cuts: [
    { shot: 'hook-photo', to: 2.25, sounds: [...RECORD, bed('walla-in-packed', -14)] },
    {
      shot: 'hook-photo',
      print: { at: 2.3, seconds: 1.3 },
      sounds: [at(0, 'switch', 2), bed('tone-room', -26)],
    },
    {
      shot: 'plan',
      titles: [{ t: 0.3, until: 2.6, kind: 'place', text: '17:05', under: 'Number 14' }],
      sounds: [
        bed('tone-room', -14),
        noise(2.85, 'nightowl-snore', -6),
        at(6.8, 'step-tile-walk-1', -14),
        at(7.15, 'step-tile-walk-2', -15),
        at(7.6, 'latch', -4),
      ],
    },
    {
      shot: 'row-out',
      to: 2,
      sounds: [bed('tone-street', -10), bed('walla-out-busy', -15), bed('tone-snow-hush', -14)],
    },
    { shot: 'row-play', to: 2, sounds: [bed('tone-street', -10), bed('walla-out-busy', -15)] },
    {
      shot: 'sample',
      titles: [{ t: 0.2, until: 2.2, kind: 'place', text: '19:00', under: 'Long Pull' }],
      sounds: [
        bed('tone-restaurant-kitchen', -13),
        bed('walla-in-busy', -14),
        noise(2.25, 'freeloader-munch', -5),
      ],
    },
    {
      shot: 'rope',
      titles: [{ t: 0.2, until: 2.4, kind: 'place', text: '22:10', under: 'The Deep End' }],
      sounds: AT_THE_ROPE,
    },
    { shot: 'rope-list', sounds: goingOn(2.95, AT_THE_ROPE) },
    {
      shot: 'drop',
      to: 2.2,
      sounds: [at(0, 'door-open', -8), ...RECORD, bed('walla-in-packed', -11)],
    },
    {
      shot: 'dance-off',
      to: 4.3,
      sounds: [...RECORD, bed('walla-in-packed', -11), at(3.6, 'applause', -10)],
    },
    {
      shot: 'photo',
      to: 2.45,
      sounds: [...RECORD, bed('walla-in-packed', -13), at(2.4, 'switch', 0)],
    },
    { shot: 'photo', from: 2.45, sounds: [bed('walla-in-packed', -20)] },
    {
      shot: 'unread',
      sounds: [
        bed('tone-room', -16),
        bed('fridge-hum', -24),
        at(0.3, 'phone-buzz', -4),
        at(1.1, 'phone-buzz', -4),
        at(1.9, 'phone-buzz', -4),
        noise(0.9, 'nightowl-snore', -6),
      ],
    },
    {
      shot: 'last-train',
      titles: [{ t: 0.2, until: 2.2, kind: 'place', text: '00:28', under: 'Last train' }],
      sounds: [
        bed('tone-night', -16),
        at(2.5, 'train-warning', -9),
        at(4.9, 'train-door-chime', -7),
        at(6.6, 'train-run', -9),
        noise(5.95, 'gymbro-oof', -5),
      ],
    },
    /* His phone, over the platform he was left on: the house, the way, the taxi; then the ride. */
    {
      shot: 'map',
      from: 6.4,
      to: 9.2,
      /* On the names of the houses, close enough to read on a phone. */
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
      shot: 'bag-has-a-chair',
      titles: [{ t: 0.2, until: 1.9, kind: 'place', text: '00:58', under: 'Fern Close' }],
      sounds: [bed('tone-room', -15), noise(0.1, 'boss-laugh', -6), noise(3.6, 'gymbro-oof', -9)],
    },
    { shot: 'afters', sounds: [bed('tone-room', -15), noise(0.2, 'boss-laugh', -7)] },
    {
      shot: 'no-taxis',
      from: 6.4,
      to: 9,
      phoneOver: { shot: 'afters', at: 4.6, high: [1.5, 1.7], middle: 0.65 },
      sounds: [bed('tone-room', -18), at(2.2, 'tap-on', -10)],
    },
    {
      shot: 'long-walk',
      to: 2.5,
      sounds: [bed('tone-snow-hush', -8), bed('wind-light', -18)],
    },
    {
      shot: 'the-key',
      titles: [{ t: 0.15, until: 2.4, kind: 'place', text: '04:20', under: 'Number 14' }],
      sounds: AT_THE_STEP,
    },
    {
      shot: 'the-key-who',
      sounds: [...goingOn(4.4, AT_THE_STEP), noise(4.8, 'billpayer-sigh', -5)],
    },
    {
      shot: 'his-hours',
      sounds: [at(0.35, 'door-unlock', -2), at(0.9, 'door-open', -5), bed('tone-room', -16)],
    },
  ],
  music: [],
  end: {
    seconds: 4.2,
    line: 'Your flat. Your roommates. Your problem.',
    sounds: [at(0.15, 'keys', -6), ...RECORD],
  },
};
