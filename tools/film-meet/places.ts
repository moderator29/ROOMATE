/**
 * Each roommate in the part of the world that suits them, and the streets
 * with everybody busy in them. Marks and lenses measured for The World
 * (`tools/film4/shots/`), with other people and other jokes on them.
 */

import { readFileSync } from 'node:fs';
import type { CharacterId } from '../../packages/content/src/index.ts';
import type { WorldKey, WorldMove } from '../../packages/content/src/film/worldTour.ts';
import type { StillActor } from '../../apps/client/src/stills/stillStage.ts';
import { ease, glide, mix } from '../film4/shot.ts';
import type { FilmShot, SoundCue } from '../film/shot.ts';

const LIPS = JSON.parse(
  readFileSync(
    new URL('../../apps/client/public/assets/voiceover/lips.json', import.meta.url),
    'utf8',
  ),
) as { readonly rate: number; readonly takes: Readonly<Record<string, string>> };

/** How far his mouth is open, `t` seconds into a take. */
function mouth(id: string, t: number): number {
  const bytes = Buffer.from(LIPS.takes[id] ?? '', 'base64');
  return t < 0 ? 0 : (bytes[Math.floor(t * LIPS.rate)] ?? 0) / 255;
}

const VOICES = 'assets/library/voiceover';
const says = (id: string, t: number): SoundCue => ({ t, file: `${VOICES}/${id}.mp3`, voice: true });
const bed = (file: string, gain: number): SoundCue => ({ t: 0, file, gain, bed: true });

/** The end of the ducks' queue at The Green, and the floor there. */
const LAST = { x: 46.9, z: 44.95, y: 2.9 } as const;
const DUCK_LINE = 5;

/** The first car of the train: on from the second, metres. */
const CAR = 20.4;
const rider = (
  id: CharacterId,
  x: number,
  far: boolean,
  rest: Partial<StillActor>,
): StillActor => ({
  id,
  x: x + CAR,
  z: far ? -30.39 : -32.41,
  facing: far ? 180 : 0,
  seat: 0.15,
  ...rest,
});
const ABOARD: readonly StillActor[] = [
  rider('cook', 21.7, true, { clip: 'seated-talk', face: 'happy' }),
  rider('shopkeeper', 22.7, true, { clip: 'seated-listen', face: 'giggle' }),
  rider('techbro', 21.7, false, { clip: 'seated-phone' }),
  rider('banker', 22.7, false, { clip: 'seated-listen', face: 'suspicious' }),
];
const FASTER = 4.1;

/** On the mole at Gull Point, between two fishing boats, the town behind her. */
const MOLE = { x: 91.4, y: 0.17, z: -94 } as const;
/** An evening walk, metres a second. */
const STROLL = 1.05;
/** A gap on the floor of the Deep End. */
const FLOOR = { x: -1.5, y: -1.15, z: -0.4 } as const;
const MORNING = 0.8;

export const PLACES: readonly FilmShot[] = [
  {
    /* A bathtub with a sail goes by on the ice, in no hurry at all. */
    id: 'tub',
    stage: 'acted',
    page: 'districts.html',
    query: 'district=green&panel=off&hour=14&minute=40',
    seconds: 3.6,
    at: (t) => ({
      cam: glide(
        { pos: [16.9, 0.1, 25.6], look: [12.5, 1.2, 17.4], fov: 42 },
        { pos: [14.6, 0.35, 23.2], look: [12.3, 1.2, 19.2], fov: 42 },
        t,
        0,
        3.6,
      ),
      cast: [],
    }),
    sounds: [bed('wind-light', -8), { t: 0.9, file: 'glide-whirr', gain: -12 }],
  },
  {
    id: 'ducks',
    stage: 'acted',
    page: 'districts.html',
    query: 'district=green&panel=off&hour=14&minute=40',
    seconds: 8,
    at: (t) => {
      const talk = mouth('M-29', t - DUCK_LINE);
      return {
        cam:
          t < DUCK_LINE - 0.3
            ? glide(
                { pos: [40.2, 1.85, 39.5], look: [38, 1.25, 35], fov: 44 },
                { pos: [47.4, 3.95, 48.1], look: [44.8, 3.05, 42.7], fov: 44 },
                t,
                0.1,
                3.9,
              )
            : /* Round behind him: he has turned on whoever is pushing in, and it is us. */
              glide(
                { pos: [46.95, 4.0, 47.8], look: [46.0, 3.4, 44], fov: 42 },
                { pos: [46.85, 3.95, 47.5], look: [46.0, 3.44, 44], fov: 41 },
                t,
                DUCK_LINE - 0.3,
                8,
              ),
        cast: [
          {
            id: 'freeloader',
            ...LAST,
            facing: t < DUCK_LINE - 0.3 ? -125 : 4,
            face: t < DUCK_LINE ? 'hungry' : 'pleading',
            clip: t < DUCK_LINE ? 'listen' : 'talk',
            talk,
            look: t < DUCK_LINE - 0.3 ? [44, 3, 42] : [46.9, 3.9, 47.6],
          },
          {
            id: 'caretaker',
            x: 44.95,
            y: 2.66,
            z: 41.7,
            facing: 31,
            clip: 'hands-hips',
            face: 'suspicious',
            look: [LAST.x, LAST.y + 0.8, LAST.z],
          },
        ],
      };
    },
    sounds: [bed('wind-light', -14), bed('walla-out-sparse', -18), says('M-29', DUCK_LINE)],
    captions: [
      {
        t: DUCK_LINE,
        until: DUCK_LINE + 2.7,
        who: 'freeloader',
        text: 'Excuse me. I was behind the duck.',
      },
    ],
  },
  {
    id: 'train-gym',
    stage: 'acted',
    grade: { curve: '0/0 0.25/0.16 0.7/0.66 1/0.97', saturation: 1.1 },
    page: 'rail.html',
    query: 'view=interior&panel=off&hour=13',
    seconds: 7,
    at: (t) => ({
      light: { fill: 1.2 },
      cam: glide(
        { pos: [16.3 + CAR, 1.55, -31.4], look: [20 + CAR, 0.72, -31.35], fov: 48 },
        { pos: [17.7 + CAR, 1.15, -31.4], look: [20 + CAR, 0.84, -31.35], fov: 42 },
        t,
        0,
        FASTER,
      ),
      cast: [
        {
          id: 'gymbro',
          x: 19.7 + CAR,
          z: -31.35,
          facing: -90,
          clip: t < FASTER ? 'pose-flex' : 'cheer',
          face: t < FASTER ? 'proud' : 'happy',
          talk: mouth('F3-15', t - FASTER),
        },
        ...ABOARD,
      ],
    }),
    sounds: [bed('train-run', -9), says('F3-15', FASTER)],
    captions: [
      {
        t: FASTER,
        until: FASTER + 2.6,
        who: 'gymbro',
        text: 'Faster! I can carry the car from here!',
      },
    ],
  },
  {
    id: 'harbour-lady',
    stage: 'acted',
    page: 'coast.html',
    query: 'district=coast&panel=off&hour=17&minute=20',
    seconds: 5.2,
    at: (t) => {
      const round = ease(t, 2.9, 3.6);
      return {
        light: { fill: 1.6 },
        cam: glide(
          { pos: [88.9, 1.5, -98.4], look: [92.1, 1.0, -92], fov: 42 },
          { pos: [89.9, 1.2, -96.6], look: [91.8, 0.98, -93], fov: 36 },
          t,
          0,
          5,
        ),
        cast: [
          {
            id: 'bosslady',
            ...MOLE,
            facing: mix(35, -152, round),
            clip: 'pose-arms-folded',
            face: t < 3.3 ? 'suspicious' : 'side-eye',
          },
          /* An evening's walk behind her: two going home, one coming out. */
          { id: 'cook', x: 87.6, y: 0.17, z: -91.5 + STROLL * t, facing: 2, speed: STROLL },
          { id: 'nurse', x: 88.4, y: 0.17, z: -91.2 + STROLL * t, facing: -2, speed: STROLL },
          { id: 'student', x: 89.9, y: 0.17, z: -82 - STROLL * t, facing: 180, speed: STROLL },
        ],
      };
    },
    sounds: [
      bed('tone-lapping', -8),
      bed('halyard-tick', -16),
      { t: 0.5, file: 'gulls', gain: -12 },
    ],
  },
  {
    id: 'club-owl',
    stage: 'acted',
    page: 'nightlife.html',
    query: 'inside=deep-end&panel=off',
    seconds: 5,
    at: (t) => ({
      light: { fill: 2.4 },
      cam: glide(
        { pos: [-4.9, 0.75, -2.9], look: [-1.5, -0.4, -0.4], fov: 46 },
        { pos: [-3.2, 0.0, -1.6], look: [-1.5, -0.25, -0.4], fov: 40 },
        t,
        0,
        3.2,
      ),
      cast: [
        {
          id: 'nightowl',
          ...FLOOR,
          facing: -125,
          clip: t < MORNING ? 'dance-groove' : t < 3 ? 'cheer' : 'dance-groove',
          face: 'happy',
          talk: mouth('M-32', t - MORNING),
        },
      ],
    }),
    sounds: [bed('club-deep-drums', -7), bed('club-deep-bass', -7), says('M-32', MORNING)],
    captions: [
      { t: MORNING, until: MORNING + 1.9, who: 'nightowl', text: 'Good morning, everybody!' },
    ],
  },
  {
    id: 'biscuit',
    stage: 'acted',
    page: 'districts.html',
    query: 'district=green&panel=off&hour=14&minute=40',
    seconds: 3.4,
    at: (t) => ({
      cam: glide(
        { pos: [16.7, 1.75, 3.3], look: [14.6, 1.12, 1.9], fov: 48 },
        { pos: [16.3, 1.6, 3.05], look: [14.7, 1.14, 2.0], fov: 43 },
        t,
        0,
        3.4,
      ),
      cast: [
        {
          id: 'freeloader',
          x: 14.55,
          y: 0.42,
          z: 2.05,
          facing: 80,
          clip: 'sip-mug',
          face: 'love-struck',
        },
      ],
    }),
    sounds: [bed('tone-cafe', -8), { t: 0.4, file: 'kettle-click', gain: -10 }],
  },
];

const keys = (...list: readonly WorldKey[]): WorldMove => ({ kind: 'keys', keys: list });
const ROW = 'play&at=home-kerb&debug=1&weather=bright';
const life = (
  id: string,
  page: string,
  query: string,
  seconds: number,
  move: WorldMove,
  sounds: readonly SoundCue[],
  lead = 0,
): FilmShot => ({ id, stage: 'empty', page: `${page}.html`, query, seconds, move, sounds, lead });

/** The streets, with everybody on some errand of their own. */
export const STREETS: readonly FilmShot[] = [
  life(
    'dusk',
    'index',
    `${ROW}&hour=16.6`,
    3.4,
    keys(
      { t: 0, pos: [-27.6, 3, 22.6], look: [-8, 1, 20.4], fov: 42 },
      { t: 3.4, pos: [-29.6, 2.7, 22.6], look: [-11, 1, 20.4], fov: 44 },
    ),
    [bed('tone-street', -10), { t: 0.4, file: 'bike-pass', gain: -4 }],
    8,
  ),
  life(
    'junction',
    'index',
    `${ROW}&hour=8.7`,
    4.2,
    keys(
      { t: 0, pos: [-10.5, 2.1, 17.4], look: [8, 0.8, 30], fov: 50 },
      { t: 4.2, pos: [-9.6, 1.7, 16.8], look: [6, 0.9, 32], fov: 46 },
    ),
    [bed('tone-street', -8), { t: 0.6, file: 'car-pass', gain: -8 }],
    6,
  ),
  life(
    'green-above',
    'districts',
    'district=green&view=above&panel=off&hour=14',
    3,
    { kind: 'push', metres: 24, rise: -10, pan: 5 },
    [bed('wind-light', -8)],
  ),
  /* A plane leaves the ground, from the same film. */
  {
    id: 'plane',
    stage: 'set',
    page: 'film3.html',
    query: '',
    from: 119.3,
    seconds: 2.2,
    lead: 0.5,
    sounds: [bed('tone-runway', -6), bed('wind-strong', -14)],
  },
  /* Inside the car, from the holiday film: its own lens, lines and lips. */
  {
    id: 'drive',
    stage: 'set',
    page: 'film3.html',
    query: '',
    from: 49.7,
    seconds: 3.55,
    lead: 0.5,
    sounds: [bed('car-drive', -12), says('F3-13', 0.15)],
    captions: [{ t: 0.15, until: 3.5, who: 'boss', text: 'I do not need the map. I am the map.' }],
  },
];
