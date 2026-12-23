/**
 * Meet the Roommates for the film tools (`tools/film/still.ts`,
 * `docs/films/meet-the-roommates/shots.md`). Every staged shot is one take on
 * one page, so a list of stills costs one load; the run-up is the tool's.
 */

import { DOOR_KNOCK_RAPS, MEET_SHOTS } from '../../packages/content/src/index.ts';
import { worldShot } from '../../packages/content/src/film/worldTour.ts';
import { PLACES, STREETS } from './places.ts';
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
  /* The hum, a creak, his munching; then somebody is behind the lens. */
  thief: [
    room('fridge-hum', -12),
    { t: 0.1, file: 'fridge-open', gain: -6 },
    { t: 0.9, file: voice('freeloader-munch'), gain: -4 },
    { t: 2.2, file: voice('freeloader-munch'), gain: -6 },
    { t: 2.9, file: voice('freeloader-gasp'), gain: -4 },
  ],
  alarm: [room('tone-room'), { t: 0, file: 'alarm', gain: -12 }],
  bathroom: [room('tone-bathroom', -14), { t: 0.05, file: 'water-run', gain: -20 }],
  queue: [room('tone-room'), { t: 1, file: 'clock-tick', gain: -12 }],
  laundry: [
    room('tone-room'),
    { t: 2.4, file: 'cloth', gain: -8 },
    { t: 5.6, file: 'clatter', gain: -3 },
  ],
  hide: [room('tone-room'), ...steps(1.2, 5, 0.17, -6), { t: 2.35, file: 'cloth', gain: -6 }],
  'landlord-knocks': [
    room('tone-next-door', -20),
    { t: 0.04 + DOOR_KNOCK_RAPS.soundAt, file: 'knock', gain: -1 },
  ],
  post: [room('tone-room')],
  lamps: [room('tone-room'), { t: 0, file: 'door-close', gain: -12 }],
  shares: [room('tone-room')],
  bills: [room('tone-room'), { t: 0.1, file: 'page-turn', gain: -6 }],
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
  home: [
    { t: 0.05, file: voice('M-34'), voice: true },
    room('tone-next-door', -20),
    ...steps(0, 5, 0.3, -9),
    { t: 0.9, file: 'keys', gain: -6 },
  ],
  laughing: [
    room('walla-in-sparse', -18),
    { t: 0, file: 'door-open', gain: -8 },
    ...laughter(0.1, -6),
    ...laughter(2.6, -9),
  ],
  hug: [room('tone-room'), { t: 2.2, file: 'cloth', gain: -8 }],
  'warm-hug': [room('tone-room', -20), { t: 2.2, file: 'cloth', gain: -8 }],
  held: [room('tone-room', -20)],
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
        { t: 0, pos: [6.3, 1.55, 4.3], look: [4.2, 0.62, 1.9] },
        { t: 5, pos: [6.1, 1.5, 4.15], look: [4.2, 0.62, 1.9] },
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

/** Old film 1 sets that still stand on today's game, their words left to the join. */
const LINEUP_AT = 10.4;
const RIDE_AT = 250.6;
const MALL_AT = 317.2;
const SELECT_AT = 53.2;
const said = (
  file: string,
  who: string,
  t: number,
  seconds: number,
  text: string,
): Pick<FilmShot, 'captions'> & { readonly voice: SoundCue } => ({
  captions: [{ t, until: t + seconds, who, text }],
  voice: { t, file: voice(file), voice: true },
});
const set = (
  name: string,
  from: number,
  seconds: number,
  lines: readonly ReturnType<typeof said>[],
  sounds: readonly SoundCue[],
  more: Partial<FilmShot> = {},
): FilmShot => ({
  id: name,
  stage: 'set',
  page: 'film1.html',
  query: 'film=one&bare',
  from,
  seconds,
  lead: 0.5,
  captions: lines.flatMap(({ captions }) => captions ?? []),
  sounds: [...lines.map(({ voice: cue }) => cue), ...sounds],
  ...more,
});
/** The stands behind the tunnel. */
const CROWD: readonly SoundCue[] = [room('walla-in-packed', -16)];
const walkOut = (from: number): SoundCue[] => steps(from, 4, 0.33, -8);
const OLD_SETS: readonly FilmShot[] = [
  set(
    'star-owl',
    LINEUP_AT + 6.8 + 0.3,
    5.6,
    [said('F1-04', 'nightowl', 2.7, 2.5, 'Night Owl. Ask me anything after midnight.')],
    [...CROWD, ...walkOut(0.1)],
  ),
  set(
    'star-gym',
    LINEUP_AT + 13.2 + 1.5,
    5.2,
    [said('F1-02', 'gymbro', 1.5, 3.4, 'Gym Bro. I lift things. Mostly the fridge.')],
    [...CROWD, ...walkOut(0)],
  ),
  set(
    'star-free',
    LINEUP_AT + 20.4 + 1.5,
    4.5,
    [said('F1-05', 'freeloader', 1.5, 2.7, 'Freeloader. I bring the vibes.')],
    [...CROWD, ...walkOut(0)],
  ),
  set(
    'star-boss',
    LINEUP_AT + 26.8 + 0.3,
    9.5,
    [said('F1-01', 'boss', 3.9, 5.4, 'Captain of the flat. Chores, rent, morale. Mostly morale.')],
    [...CROWD, ...walkOut(0).slice(0, 3), { t: 1.35, file: 'clatter', gain: -6 }],
  ),
  set('roster', LINEUP_AT + 36.8, 5.8, [], [...CROWD, { t: 3.8, file: 'applause', gain: -8 }]),
  set('select', SELECT_AT, 5.4, [], [{ t: 0.9, file: voice('F1-06'), voice: true }], {
    html: true,
    across: 960,
  }),
  set('number-14', 60.4, 4.2, [], [room('tone-row-night', -16), room('wind-light', -14)]),
  set(
    'ride',
    RIDE_AT,
    5.9,
    [said('F1-32', 'boss', 0.3, 3.1, 'Everyone in! The mall waits for nobody.')],
    [room('tone-street', -12), { t: 0.2, file: 'car-door-open', gain: -8 }],
  ),
  set('mall-in', MALL_AT, 3.4, [], [room('tone-atrium', -12), room('walla-in-busy', -16)]),
  set(
    'mall-lamp',
    MALL_AT + 7,
    3.2,
    [said('F1-20', 'billpayer', 0, 3, 'We came for one lamp. One.')],
    [room('tone-atrium', -16)],
  ),
  set(
    'mall-card',
    MALL_AT + 10.2,
    2.6,
    [said('F1-21', 'boss', 0.2, 2.4, 'Card, please. I have got this.')],
    [room('tone-atrium', -16)],
  ),
  set(
    'mall-declined',
    MALL_AT + 14.4,
    4.0,
    [said('F1-23', 'freeloader', 0, 4, 'Declined? Rude. Try it again, but nicer.')],
    [room('tone-atrium', -16), { t: 0, file: 'error', gain: -10 }],
  ),
];

/** The city, from The World's own tested views. */
const city = (name: string, id: string, seconds: number, sounds: readonly SoundCue[]): FilmShot => {
  const world = worldShot(id);
  if (world === undefined) throw new Error(`The World has no shot ${id}`);
  return {
    id: name,
    stage: 'empty',
    page: world.page,
    query: world.query,
    move: world.move,
    seconds,
    sounds,
  };
};
const CITY: readonly FilmShot[] = [
  city('city-skyline', 'skyline', 3, [room('tone-night-city', -12)]),
  city('city-row', 'market-row', 3, [room('tone-street', -12)]),
  city('city-river', 'river', 3, [room('tone-river', -10)]),
  city('city-square', 'square', 3, [room('tone-fountain', -12)]),
  city('city-rail', 'rail-aerial', 1.8, [room('train-run', -8)]),
  city('city-train', 'train', 3, [room('train-run', -8)]),
  city('city-beach', 'beach', 3, [room('tone-waves', -8), { t: 0.3, file: 'gulls', gain: -8 }]),
  city('city-boats', 'speedboat', 3, [room('engine-small', -10), room('tone-waves', -12)]),
  city('city-harbour', 'harbour', 3, [room('tone-lapping', -8), room('gulls', -14)]),
  city('city-club', 'club', 3, [room('club-deep-drums', -6), room('club-deep-bass', -6)]),
  city('city-food', 'food-court', 3, [room('walla-in-busy', -8)]),
  city('city-lampside', 'lampside', 3, [room('tone-lampside-night', -8)]),
];

/** Seconds of a shot the cut uses: no more is drawn. */
const USED: Readonly<Record<string, number>> = {
  billpayer: 4.4,
  alarm: 3.3,
  queue: 7.1,
  'landlord-knocks': 3.9,
  post: 5.1,
  laughing: 3.2,
  map: 3.8,
  ride: 5.6,
  roster: 4.8,
  'city-lampside': 2.7,
  'city-train': 1.5,
  'city-beach': 1.5,
  'city-boats': 1.8,
  'up-row': 2.6,
  'city-harbour': 1.8,
  ducks: 7.7,
  biscuit: 3,
};
/** The laundry begins at the squat; the sock before it is not in the cut. */
const SQUAT = 3.05;
/** Faces up a little by day; the thief's lifted to the fridge's light. */
const DAY = { curve: '0/0 0.22/0.27 0.55/0.63 1/1', saturation: 1.08 } as const;
const NIGHT = { curve: '0/0 0.1/0.15 0.3/0.39 0.65/0.69 1/0.98', saturation: 0.94 } as const;
/** His eyes over the box have to be read on a phone. */
const MOONLIT = { curve: '0/0 0.12/0.17 0.45/0.53 1/1', saturation: 1.05 } as const;
/** The Glasshouse's white winter outside washes the room out: its colours back. */
const GLASS = { curve: '0/0 0.25/0.21 0.6/0.63 1/1', saturation: 1.14 } as const;
/** The street's winter air is milky: real darks and its colours again. */
const STREET = { curve: '0/0 0.25/0.14 0.62/0.58 0.9/0.93 1/1', saturation: 1.2 } as const;
/** The lamps are on and her face is not lost. */
const DUSK = { curve: '0/0 0.12/0.2 0.35/0.5 0.7/0.8 1/1', saturation: 1.06 } as const;
const SNOW = { curve: '0/0 0.25/0.19 0.65/0.63 1/1', saturation: 1.15 } as const;
const GRADES: Readonly<Record<string, FilmShot['grade']>> = {
  hide: DAY,
  post: DAY,
  'landlord-knocks': DAY,
  billpayer: DAY,
  bosslady: DAY,
  alarm: DAY,
  bathroom: DAY,
  queue: DAY,
  laundry: DAY,
  thief: NIGHT,
  untouched: MOONLIT,
  knock: DAY,
  protein: GLASS,
  bills: DAY,
  shares: DAY,
  'city-beach': SNOW,
  'harbour-lady': DUSK,
  'mall-lamp': DAY,
  'mall-card': DAY,
  'mall-declined': DAY,
  ride: STREET,
  junction: STREET,
  'city-square': STREET,
  ducks: SNOW,
  tub: SNOW,
};
function graded(shot: FilmShot): FilmShot {
  const grade = GRADES[shot.id];
  return grade === undefined ? shot : { ...shot, grade };
}

function used(shot: FilmShot): FilmShot {
  const seconds = USED[shot.id];
  if (seconds !== undefined) return { ...shot, seconds };
  if (shot.id !== 'laundry') return shot;
  return {
    ...shot,
    from: (shot.from ?? 0) + SQUAT,
    seconds: 4.9,
    captions: (shot.captions ?? [])
      .filter(({ t }) => t >= SQUAT)
      .map((one) => ({ ...one, t: one.t - SQUAT, until: one.until - SQUAT })),
    sounds: (shot.sounds ?? [])
      .filter(({ t, bed }) => bed === true || t >= SQUAT)
      .map((one) => (one.bed === true ? one : { ...one, t: one.t - SQUAT })),
  };
}

/** Shot by shot as the cut runs, then the played ones, the old sets and the city. */
export const SHOTS: readonly FilmShot[] = [
  ...STAGED,
  ...PLAYED,
  ...OLD_SETS,
  ...CITY,
  ...PLACES,
  ...STREETS,
]
  .map(used)
  .map(graded);
