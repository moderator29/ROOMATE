/**
 * What is heard and read in each shot of The World (`docs/films/world/shots.md`).
 * Every word is a voice take with its caption (`voices.ts`); every other
 * sound is the game's own.
 */

import type { Caption, SoundCue } from '../film/shot.ts';
import { say, type Said } from './voices.ts';

export interface Cues {
  readonly captions?: readonly Caption[];
  readonly sounds: readonly SoundCue[];
}

const bed = (file: string, gain = -14): SoundCue => ({ t: 0, file, gain, bed: true });
const at = (t: number, file: string, gain = -8): SoundCue => ({ t, file, gain });
/** Steps in snow or on boards, one every `every` seconds. */
const steps = (file: string, from: number, until: number, every: number, gain = -16): SoundCue[] =>
  Array.from({ length: Math.floor((until - from) / every) + 1 }, (_, i) =>
    at(from + i * every, `${file}-${String((i % 3) + 1)}`, gain),
  );
/** What is heard in a shot, and who speaks in it. */
const heard = (sounds: readonly SoundCue[], ...said: readonly Said[]): Cues => ({
  captions: said.map(({ caption }) => caption),
  sounds: [...sounds, ...said.map(({ sound }) => sound)],
});

export const CUES: Readonly<Record<string, Cues>> = {
  'descent-hold': heard([bed('wind-light', -14), bed('tone-night-city', -20)], say(0.4, 'F4-01')),
  /* The motto began in the hold, and its words stay up; this take's own clock is 9 seconds on. */
  descent: {
    captions: [{ ...say(4.775, 'F4-01').caption, t: 0 }, say(12.875, 'F4-48').caption],
    sounds: [
      bed('wind-light', -14),
      bed('tone-night-city', -20),
      at(14.8, 'wind-gust', -20),
      say(12.875, 'F4-48').sound,
    ],
  },
  'flat-in': heard(
    [bed('tone-room', -18), bed('kettle', -26), at(1.2, 'glass', -20)],
    say(0.5, 'F4-02'),
    say(5.5, 'F4-03'),
  ),
  ridge: heard(
    [bed('tone-street'), bed('walla-out-sparse', -20), ...steps('step-slipper', 0.1, 3.9, 0.48)],
    say(2.4, 'F4-04'),
  ),
  'market-row': heard(
    [bed('tone-market', -12), bed('walla-out-busy', -18), at(3.2, 'stall-call-1', -18)],
    say(0.3, 'F4-05'),
  ),
  walkers: heard([
    bed('tone-street', -14),
    bed('walla-out-busy', -14),
    ...steps('step-walk', 0.2, 3.6, 0.5, -22),
  ]),
  bikes: heard([
    bed('tone-street', -14),
    at(1.6, 'bike-pass', -12),
    at(3.4, 'bike-freewheel', -16),
  ]),
  /* The same seconds as the mouths in `film3/sets/RingRoadSet.tsx`. */
  junction: heard(
    [bed('tone-ring-road', -12), at(0.4, 'car-pass', -16), at(7.4, 'horn-car', -20)],
    say(0.3, 'F4-16'),
    say(5.4, 'F4-49'),
    say(8.24, 'F4-50'),
    say(10.76, 'F4-51'),
  ),
  'market-hall': heard(
    [bed('walla-in-busy', -16), bed('tone-market', -18), at(2.8, 'crate', -18)],
    say(0.2, 'F4-06'),
  ),
  'corner-shop': heard([bed('tone-street', -14), bed('walla-out-sparse', -20)], say(0.2, 'F4-07')),
  square: heard(
    [bed('tone-fountain', -20), bed('walla-out-busy', -18), at(0.1, 'bird-1', -20)],
    say(0.2, 'F4-08'),
  ),
  reception: heard([bed('tone-ward', -14), at(0.1, 'call-chime', -16)], say(1.15, 'F4-09')),
  ward: heard(
    [bed('tone-ward', -14), at(0.2, 'monitor-beep', -20), at(1.4, 'monitor-beep', -20)],
    say(1.1, 'F4-10'),
  ),
  'hotel-lobby': heard(
    [bed('tone-atrium', -16), bed('walla-in-sparse', -20), at(3.4, 'lift-ding', -16)],
    say(0.45, 'F4-11'),
  ),
  'hotel-roof': heard([bed('wind-light', -16), bed('tone-lapping', -16), at(1.2, 'splash', -14)]),
  'hotel-room': heard(
    [bed('tone-room', -16), at(0.2, 'fridge-open', -14), at(3, 'fridge-close', -14)],
    say(0.6, 'F4-12'),
  ),
  'up-row': heard([bed('wind-light', -10), at(0.2, 'wind-gust', -14)]),
  'map-day': heard([bed('wind-light', -22), at(1.5, 'page-turn', -12)], say(0.4, 'F4-13')),
  'map-ride': heard([bed('wind-light', -22), at(3.1, 'car-pull-away', -12)]),
  'green-above': heard(
    [bed('wind-light', -14), bed('tone-garden', -20), at(3.4, 'bird-3', -18)],
    say(0.3, 'F4-14'),
  ),
  tub: heard([
    bed('wind-light', -16),
    at(1, 'glide-whirr', -14),
    ...steps('pad-board', 0.2, 3.3, 0.46),
  ]),
  queue: heard([bed('wind-light', -16), bed('tone-garden', -22)], say(0.4, 'F1-42')),
  biscuit: heard(
    [bed('tone-cafe'), bed('kettle', -20), at(0.9, 'glass', -14)],
    say(0.2, 'F4-15', -1),
  ),
  cab: heard([bed('car-drive', -12), bed('tone-street', -20)], say(0.5, 'F1-55')),
  towers: heard([bed('wind-light', -14), bed('tone-street', -18)], say(0.3, 'F4-17')),
  studio: heard(
    [bed('tone-room', -18), bed('tone-river', -22), at(0.3, 'door-open', -18)],
    say(0.5, 'F4-18'),
  ),
  'mall-entrance': heard([bed('tone-atrium', -14), bed('walla-in-busy', -18)], say(0.2, 'F4-19')),
  'mall-atrium': heard([
    bed('tone-atrium', -14),
    bed('walla-in-busy', -16),
    bed('escalator-hum', -22),
  ]),
  escalator: heard([bed('tone-atrium'), bed('escalator-hum', -18), bed('walla-in-busy', -20)]),
  fashion: heard(
    [bed('tone-atrium', -18), at(0.2, 'cloth', -14), at(2.9, 'zip', -16)],
    say(0.2, 'F4-20'),
  ),
  supermarket: heard(
    [bed('tone-supermarket', -14), at(0.1, 'till', -16), at(3, 'cart', -18)],
    say(0.3, 'F4-21'),
  ),
  forkyard: heard(
    [bed('walla-in-packed', -18), bed('griddle-sizzle', -20), at(0.2, 'clatter', -20)],
    say(0.3, 'F4-22'),
  ),
  'ninth-course': heard(
    [bed('tone-venue', -18), bed('walla-in-sparse', -20), at(3.2, 'glass', -14)],
    say(0.2, 'F4-23'),
  ),
  dealer: heard([bed('tone-atrium', -18), at(0.1, 'car-door', -16)], say(0.4, 'F4-24')),
  'station-above': heard([bed('train-run', -14), bed('wind-light', -18)]),
  concourse: heard(
    [bed('walla-in-busy', -16), bed('tone-atrium', -18), at(0, 'radio/pa-chime', -22)],
    say(0.3, 'F4-25'),
  ),
  /* Its fares are cut out: the words stay up over the cut, as the voice does. */
  'map-train': {
    captions: [
      { ...say(0.5, 'F4-26').caption, until: 1.95 },
      { ...say(4, 'F4-26').caption, until: 5.1 },
    ],
    sounds: [
      bed('wind-light', -22),
      at(0.7, 'page-turn', -14),
      at(1.7, 'page-turn', -14),
      at(4, 'train-run', -22),
      say(0.5, 'F4-26').sound,
    ],
  },
  platform: heard([
    bed('walla-in-busy', -16),
    at(0.2, 'train-brakes', -16),
    at(2.6, 'train-door-chime', -12),
  ]),
  'taken-wide': heard([bed('train-cabin'), bed('walla-in-sparse', -20)]),
  taken: heard(
    [bed('train-cabin'), bed('walla-in-sparse', -20)],
    say(0.3, 'F4-27'),
    say(2.4, 'F4-28'),
  ),
  'rail-aerial': heard([
    bed('train-run', -12),
    bed('wind-light', -16),
    at(0.4, 'radio/STN-05', -10),
  ]),
  'airport-aerial': heard([bed('tone-runway', -12), bed('wind-light', -18)], say(0.4, 'F4-29')),
  'airport-hall': heard([
    bed('tone-atrium', -14),
    bed('walla-in-busy', -18),
    at(0.2, 'radio/ANN-06', -9),
  ]),
  'check-in': heard([bed('tone-atrium', -14), bed('walla-in-busy', -20), at(1.6, 'zip', -16)]),
  security: heard([
    bed('tone-atrium', -16),
    at(0.1, 'notice-chime', -18),
    at(1.6, 'gate-paddle', -16),
  ]),
  gate: heard([bed('tone-atrium', -18), bed('walla-in-busy', -18)], say(0.15, 'F4-30')),
  apron: heard([bed('tone-runway', -12), bed('engine-diesel', -20)], say(0.2, 'F4-31')),
  passport: heard([bed('tone-atrium', -16), bed('walla-in-busy', -20)], say(0.35, 'F3-16')),
  blinds: heard(
    [bed('train-cabin', -16), at(0.1, 'blind', -14), at(2.2, 'blind', -14)],
    say(0.26, 'F3-27'),
    say(2.31, 'F3-28'),
  ),
  'take-off': heard([bed('tone-runway', -10), bed('wind-strong', -14)], say(0.8, 'F3-29')),
  tomato: heard(
    [bed('tone-waves', -12), at(0.1, 'gulls', -18)],
    say(0.22, 'F3-34'),
    say(2.52, 'F3-35'),
  ),
  business: heard([bed('train-cabin', -16), at(0.5, 'glass', -12), at(1.7, 'cart', -18)]),
  belted: heard([bed('train-cabin', -18)], say(0.46, 'F3-25')),
  'coast-above': heard([bed('tone-waves', -10), bed('wind-light', -18), at(0.4, 'gulls', -16)]),
  tram: heard([bed('tone-waves', -14), at(0, 'tram-pass', -12)]),
  beach: heard([bed('tone-waves', -10), at(3.9, 'gulls', -18)], say(0.2, 'F4-32')),
  'beach-bar': heard([
    bed('tone-waves', -14),
    bed('walla-out-sparse', -16),
    at(0.4, 'bottle', -12),
  ]),
  'harbour-day': heard(
    [bed('tone-lapping', -12), bed('halyard-tick', -20), at(4, 'gulls', -18)],
    say(0.2, 'F4-33'),
  ),
  yachts: heard([bed('tone-lapping', -12), at(3.6, 'ferry-horn', -22)], say(0.2, 'F4-34')),
  saloon: heard([bed('tone-room', -18), bed('tone-lapping', -16), bed('hull-creak', -22)]),
  speedboat: heard([bed('engine-small', -14), bed('tone-waves', -14), at(1.2, 'splash', -14)]),
  cliffs: heard([bed('tone-waves', -8), at(0.4, 'gulls', -16), at(2, 'wind-gust', -18)]),
  sunset: heard(
    [bed('tone-waves', -10), at(0.3, 'gulls', -20)],
    say(1.2, 'F4-35'),
    say(3.5, 'F4-36'),
  ),
  'larkhill-above': heard(
    [bed('tone-larkhill-day', -12), bed('wind-light', -20)],
    say(0.3, 'F4-37'),
  ),
  lane: heard([bed('tone-larkhill-night', -14), at(0.9, 'dog-1', -24)]),
  'number-nine': heard([bed('tone-room', -18), bed('clock-tick', -14)], say(0.2, 'F4-38')),
  'number-four': heard([bed('tone-kitchen', -16), at(3, 'kettle-click', -16)], say(0.3, 'F4-39')),
  glasshouse: heard([
    bed('tone-room', -18),
    bed('walla-in-sparse', -20),
    at(1.4, 'neighbour-laugh', -18),
  ]),
  supper: heard(
    [bed('walla-in-packed', -18), at(0.4, 'clatter', -20), at(1.6, 'glass', -16)],
    say(0.1, 'F4-40'),
    say(2.1, 'F4-41'),
  ),
  'map-night': heard(
    [
      bed('tone-night-city', -18),
      bed('club-deep-bass', -20),
      at(0.7, 'page-turn', -14),
      at(2.8, 'page-turn', -16),
    ],
    say(0.3, 'F2-09'),
  ),
  'club-street': heard([bed('tone-lampside-night', -12), bed('club-deep-bass', -16)]),
  lampside: heard([bed('tone-lampside-night', -12), bed('walla-out-busy', -18)], say(0.2, 'F4-42')),
  club: heard(
    [bed('club-deep-drums', -10), bed('club-deep-bass', -10), bed('walla-in-packed', -18)],
    say(0.2, 'F4-43', 1),
  ),
  'dance-floor': heard(
    [bed('club-deep-drums', -8), bed('club-deep-bass', -8), bed('walla-in-packed', -18)],
    say(1.5, 'F2-26', 1),
  ),
  'long-night': heard(
    [bed('tone-venue-music', -12), bed('walla-in-packed', -20), at(2.6, 'glass', -14)],
    say(0.4, 'F2-28'),
  ),
  late: heard([bed('tone-row-night', -12), bed('tone-snow-hush', -18)], say(0.3, 'F4-44')),
  'row-night': heard([bed('tone-snow-hush', -20), ...steps('step-slipper', 0.2, 2.8, 0.5, -20)]),
  hush: heard([
    bed('tone-room', -18),
    bed('clock-tick', -18),
    ...steps('pad-board', 0.2, 3.4, 0.8, -22),
  ]),
  sits: heard([bed('tone-room', -18), bed('clock-tick', -18), at(0.3, 'sit', -12)]),
  'flat-out': heard(
    [bed('tone-room', -18), bed('clock-tick', -18)],
    say(0.4, 'F4-45'),
    say(2.7, 'F4-46'),
  ),
  ascent: heard([bed('tone-snow-hush', -14), bed('wind-light', -16), at(4, 'wind-gust', -20)]),
};
