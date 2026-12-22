/**
 * The City Never Sleeps, first cut (`docs/films/night/shots.md`): the shots
 * whose sets have been looked at. The others join as their places are seen.
 */

import type { FilmShot } from '../shot.ts';
import { actor, lens, staged } from './kit.ts';

/* ---------------------------------------------------------------- the flat */

const FLAT = 'set=flat&outside=winter';
const OWL = actor('nightowl', 4.2, 3.9, 180, {
  on: { home: 'flat', thing: 'sofa', seat: 0 },
  clip: 'seated-doze',
  face: 'asleep',
});
const OWL_LENS = lens([4.0, 1.0, 1.35], [4.4, 0.56, 3.9], 38);

const PLAN: FilmShot = {
  id: 'plan',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=17.1`,
  ...staged({
    seconds: 8,
    stage: {
      cast: [
        actor('boss', 3.05, 1.75, 300, { clip: 'talk', face: 'cheeky' }),
        actor('billpayer', 2.0, 1.75, 75, { clip: 'listen', face: 'deadpan' }),
        actor('gymbro', 1.35, 3.6, 95, { clip: 'pose-flex', face: 'cheeky' }),
        actor('freeloader', 1.5, 2.65, 100, { face: 'happy', look: [4.2, 0.8, 3.9] }),
        OWL,
      ],
    },
    said: [
      { id: 'F2-01', t: 0.35 },
      { id: 'F2-19', t: 5.15 },
    ],
    beats: [
      { t: 4.6, cast: { boss: { clip: 'listen', facing: 60 } } },
      { t: 5.0, cast: { nightowl: { face: 'sleepy' } } },
      { t: 6.75, cast: { nightowl: { face: 'asleep' } } },
      {
        t: 6.9,
        over: 1.1,
        cast: {
          boss: { clip: 'sneak', speed: 0.8, facing: 280, x: 2.35, z: 2.1, face: 'cheeky' },
          billpayer: { clip: 'sneak', speed: 0.8, facing: 290, x: 1.3, z: 2.05 },
          gymbro: { clip: 'sneak', speed: 0.8, facing: 215, x: 1.05, z: 3.15 },
          freeloader: { clip: 'sneak', speed: 0.8, facing: 270, x: 0.75, z: 2.65 },
        },
      },
    ],
    cuts: [
      {
        t: 0,
        from: lens([5.6, 0.95, 1.95], [2.0, 0.72, 2.75], 44),
        to: lens([5.1, 0.95, 2.05], [2.0, 0.72, 2.7], 42),
      },
      { t: 4.9, from: OWL_LENS },
      { t: 6.9, from: lens([5.2, 0.95, 2.1], [1.4, 0.65, 2.55], 40) },
    ],
  }),
};

const UNREAD: FilmShot = {
  id: 'unread',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=23.5`,
  ...staged({ seconds: 2.6, stage: { cast: [OWL] }, cuts: [{ t: 0, from: OWL_LENS }] }),
};

/* ----------------------------------------------------------- the Deep End */

const CLUB = 'inside=deep-end&panel=off';
/** Shoulders touching at the pool's edge; one raccoon's width is free at the right. */
const PALS = [
  actor('gymbro', -9.2, -1.35, 275, { face: 'crying-laughing' }),
  actor('billpayer', -9.3, -0.78, 272, { face: 'happy' }),
  actor('boss', -9.15, -0.12, 270, { face: 'crying-laughing' }),
  actor('freeloader', -9.35, 0.52, 266, { face: 'giggle' }),
];
/** From the phone that takes the picture; its own light is the flash. */
const PHONE_LENS = lens([-13, 1.0, -0.05], [-9, 0.78, -0.05], 34);
const PHONE_LAMP = 9;

const HOOK: FilmShot = {
  id: 'hook-photo',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 3.2,
    stage: { cast: PALS, light: { fill: PHONE_LAMP } },
    said: [{ id: 'F2-30', t: 0.15 }],
    beats: [{ t: 2.2, cast: { boss: { face: 'cheeky' } } }],
    cuts: [{ t: 0, from: PHONE_LENS }],
  }),
};

const DANCE: FilmShot = {
  id: 'dance-off',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 4.6,
    stage: {
      cast: [actor('gymbro', -5.2, 0.35, 285, { y: -1.15, clip: 'dance-party', face: 'cheeky' })],
      light: { fill: 6 },
    },
    said: [{ id: 'F2-26', t: 0.5 }],
    cuts: [
      {
        t: 0,
        from: lens([-7.1, -0.45, 1.3], [-4.9, -0.5, 0.2], 44),
        to: lens([-6.9, -0.45, 0.9], [-4.9, -0.5, 0.25], 38),
      },
    ],
  }),
};

const PHOTO: FilmShot = {
  id: 'photo',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 6.6,
    stage: { cast: PALS, light: { fill: PHONE_LAMP } },
    said: [
      { id: 'F2-29', t: 0.1 },
      { id: 'F2-31', t: 2.75 },
      { id: 'F2-32', t: 5.0 },
    ],
    beats: [
      { t: 2.0, cast: { gymbro: { clip: 'dance-party', face: 'cheeky' } } },
      { t: 2.6, cast: { boss: { face: 'frustrated', facing: 310 }, gymbro: { clip: null } } },
      { t: 4.8, cast: { gymbro: { face: 'sad' } } },
    ],
    cuts: [
      { t: 0, from: PHONE_LENS },
      { t: 2.7, from: lens([-11.3, 1.0, -0.6], [-9.2, 0.85, -0.15], 34) },
      { t: 4.9, from: lens([-11.2, 1.0, -1.2], [-9.2, 0.85, -1.35], 34) },
    ],
  }),
};

/* ------------------------------------------------------------- the street */

const STREET = 'play&debug=1&season=winter';
/** The pavement with its snow on, metres. */
const PAVE = 0.17;
/** Number 14's door, and the line the four stand on. */
const STEP = { x: -18.3, z: 18.75 } as const;

/** The game's own player, put down behind the lens: he is the Boss too. */
const away = (x: number, z: number): string => `spot=${String(x)},${String(z)},90`;

const KEY_LENS = lens([STEP.x + 0.8, 1.15, 23.2], [STEP.x + 0.7, 0.95, 18.2], 38);
const speaker = (x: number, z: number, side: number): ReturnType<typeof lens> =>
  lens([x + side, 1.12, z + 2.1], [x, 1.02, z], 30);

const KEY: FilmShot = {
  id: 'the-key',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&${away(30, 18.75)}&hour=4.33`,
  ...staged({
    seconds: 9.6,
    stage: {
      cast: [
        actor('billpayer', STEP.x - 0.5, STEP.z + 0.35, 15, { y: PAVE, face: 'sleepy' }),
        actor('boss', STEP.x + 0.35, STEP.z - 0.1, 10, { y: PAVE, face: 'cheeky' }),
        actor('gymbro', STEP.x + 1.25, STEP.z + 0.2, 350, { y: PAVE, face: 'deadpan' }),
        actor('freeloader', STEP.x + 2.1, STEP.z + 0.45, 335, { y: PAVE, face: 'giggle' }),
      ],
    },
    said: [
      { id: 'F2-33', t: 0.2 },
      { id: 'F2-34', t: 2.95 },
      { id: 'F2-36', t: 4.55 },
      { id: 'F2-37', t: 6.75 },
    ],
    beats: [
      { t: 4.4, cast: { boss: { face: 'suspicious', facing: 40 } } },
      {
        t: 6.55,
        over: 0.4,
        cast: { boss: { facing: 75 }, billpayer: { facing: 60, face: 'deadpan' } },
      },
    ],
    cuts: [
      { t: 0, from: KEY_LENS },
      { t: 2.85, from: speaker(STEP.x + 1.25, STEP.z + 0.2, -0.4) },
      { t: 4.4, from: KEY_LENS },
      { t: 6.65, from: speaker(STEP.x + 2.1, STEP.z + 0.45, -0.7) },
    ],
  }),
};

const WALK: FilmShot = {
  id: 'long-walk',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&${away(30, 18.75)}&hour=4.33`,
  ...staged({
    seconds: 3,
    stage: {
      cast: (['boss', 'billpayer', 'gymbro', 'freeloader'] as const).map((id, i) =>
        actor(id, -26 - i * 1.4, 19.05, 90, { y: PAVE, speed: 1.2, face: 'sleepy' }),
      ),
    },
    beats: [
      {
        t: 0,
        over: 3,
        cast: {
          boss: { x: -22.4 },
          billpayer: { x: -23.8 },
          gymbro: { x: -25.2 },
          freeloader: { x: -26.6 },
        },
      },
    ],
    cuts: [{ t: 0, from: lens([-42, 11, 27.5], [-18, 1, 19], 32) }],
  }),
};

const ROPE_Z = -32.95;
const ROPE: FilmShot = {
  id: 'rope',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=deep-end-front&${away(-60, -31)}&hour=22.17`,
  ...staged({
    seconds: 6.6,
    stage: {
      cast: [
        actor('boss', -87.6, ROPE_Z, 285, { y: PAVE, face: 'cheeky' }),
        actor('billpayer', -86.8, ROPE_Z + 0.5, 290, { y: PAVE, face: 'deadpan' }),
        actor('freeloader', -86.0, ROPE_Z, 290, { y: PAVE, face: 'giggle' }),
      ],
    },
    said: [
      { id: 'F2-20', t: 0.9 },
      { id: 'F2-21', t: 3.05 },
      { id: 'F2-22', t: 4.55 },
    ],
    cuts: [
      {
        t: 0,
        from: lens([-79.5, 1.6, -28], [-88, 1.8, -34], 42),
        to: lens([-81, 1.4, -28.8], [-88, 1.5, -34], 40),
      },
      { t: 2.95, from: lens([-88.9, 1.15, -30.9], [-86.8, 1.0, ROPE_Z + 0.5], 32) },
      { t: 4.45, from: lens([-89.7, 1.15, -31.3], [-87.6, 1.0, ROPE_Z], 32) },
    ],
  }),
};

const ROW: FilmShot = {
  id: 'row-play',
  stage: 'play',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&spot=6,18.9,270&hour=17.05`,
  seconds: 3.2,
  hands: [{ kind: 'stick', t: 0.3, until: 3.1, lean: [0, -1] }],
};

/* ------------------------------------------------------------ the station */

/** The middle car's three doorways, one raccoon each (`HERO_TRAIN_DOORS`). */
const DOORS = [13.65, 19.85, 26.05] as const;
const TRAIN: FilmShot = {
  id: 'last-train',
  stage: 'acted',
  page: 'rail.html',
  query: 'view=platform&panel=off&hour=0&minute=24',
  ...staged({
    seconds: 8,
    stage: {
      cast: [
        actor('boss', DOORS[0], -31.7, 180, { face: 'gasp' }),
        actor('billpayer', DOORS[1], -31.75, 180, { face: 'deadpan' }),
        actor('freeloader', DOORS[2], -31.7, 180, { face: 'giggle' }),
        actor('gymbro', DOORS[1], -34.9, 0, { face: 'gasp' }),
      ],
    },
    said: [
      { id: 'F2-14', t: 0.4 },
      { id: 'F2-16', t: 3.0 },
    ],
    beats: [{ t: 5.9, cast: { gymbro: { face: 'sad', clip: null } } }],
    cuts: [
      { t: 0, from: lens([9.5, 1.5, -39.2], [21, 1.1, -32.8], 42) },
      { t: 2.9, from: lens([20.9, 1.2, -36.9], [19.75, 0.95, -32.6], 34) },
      { t: 5.9, from: lens([17.7, 1.1, -33.6], [19.85, 0.95, -34.9], 36) },
    ],
  }),
};

/* ---------------------------------------------------------------- the map */

const byId = (id: string): string => `[data-testid="${id}"]`;
const LARKHILL = 'mainland/riverside/larkhill';

/** Real play, held upright: `--upright` when it is filmed. */
const MAP: FilmShot = {
  id: 'map',
  stage: 'play',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&spot=60,18.9,90&hour=0.4`,
  seconds: 7,
  across: 390,
  hands: [
    { kind: 'tap', t: 0.4, on: byId('go-slot') },
    { kind: 'tap', t: 2.6, on: byId(`mark-${LARKHILL}`) },
  ],
};

export const SHOTS: readonly FilmShot[] = [
  HOOK,
  PLAN,
  ROW,
  ROPE,
  DANCE,
  PHOTO,
  UNREAD,
  TRAIN,
  MAP,
  WALK,
  KEY,
];
