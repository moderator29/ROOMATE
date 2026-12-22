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
const OWL_SHOES = {
  id: 'owl-shoes',
  prop: { kind: 'slippers', width: 0.36, depth: 0.28, height: 0.1 },
  x: 3.35,
  y: 0.012,
  z: 3.15,
  turn: 25,
} as const;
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
        actor('boss', 2.3, 2.3, 85, { clip: 'talk', face: 'cheeky' }),
        actor('billpayer', 1.75, 1.6, 80, {
          clip: 'listen',
          face: 'deadpan',
          look: [2.3, 0.9, 2.3],
        }),
        actor('gymbro', 1.2, 3.65, 95, { clip: 'pose-arms-folded', face: 'cheeky' }),
        actor('freeloader', 1.45, 2.85, 95, { face: 'happy', look: [4.2, 0.8, 3.9] }),
        OWL,
      ],
      /* He came from outside, early: his things are where he stepped out of them. */
      food: [OWL_SHOES],
    },
    said: [
      { id: 'F2-01', t: 0.35 },
      { id: 'F2-19', t: 5.15 },
    ],
    beats: [
      { t: 4.6, cast: { boss: { clip: 'listen', facing: 70, look: [4.2, 0.8, 3.9] } } },
      { t: 5.0, cast: { nightowl: { face: 'sleepy' } } },
      { t: 6.75, cast: { nightowl: { face: 'asleep' } } },
      {
        t: 6.9,
        over: 1.1,
        cast: {
          boss: { clip: 'sneak', speed: 0.8, facing: 275, x: 1.55, z: 2.4, face: 'cheeky' },
          billpayer: { clip: 'sneak', speed: 0.8, facing: 300, x: 1.05, z: 2.0 },
          gymbro: { clip: 'sneak', speed: 0.8, facing: 200, x: 0.95, z: 3.2 },
          freeloader: { clip: 'sneak', speed: 0.8, facing: 268, x: 0.7, z: 2.75 },
        },
      },
    ],
    cuts: [
      {
        t: 0,
        from: lens([4.75, 0.98, 1.72], [1.7, 0.76, 2.6], 46),
        to: lens([4.5, 0.98, 1.78], [1.7, 0.78, 2.55], 43),
      },
      { t: 4.9, from: OWL_LENS },
      { t: 6.9, from: lens([4.75, 0.98, 1.72], [1.1, 0.72, 2.65], 42) },
    ],
  }),
};

const UNREAD: FilmShot = {
  id: 'unread',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=23.5`,
  ...staged({
    seconds: 2.6,
    stage: { cast: [OWL], food: [OWL_SHOES] },
    cuts: [{ t: 0, from: OWL_LENS }],
  }),
};

/* ----------------------------------------------------------- the Deep End */

const CLUB = 'inside=deep-end&panel=off';
const AT_PHONE = [-12.4, 1.0, 0] as const;
/**
 * A huddle, not a row: one low in front, one squeezed in behind, heads
 * together. The Freeloader's far arm is held out round nobody, and that is
 * where the Night Owl would have stood.
 */
const PALS = [
  actor('billpayer', -9.0, -0.95, 292, { face: 'deadpan', look: AT_PHONE }),
  actor('gymbro', -9.75, -0.62, 262, { clip: 'basket-squat', face: 'giggle', look: AT_PHONE }),
  actor('boss', -9.15, -0.3, 276, { face: 'cheeky', look: AT_PHONE }),
  actor('freeloader', -9.3, 0.38, 258, {
    face: 'happy',
    look: AT_PHONE,
    armful: { ahead: 0.12, up: 0.86, apart: 1.25 },
  }),
];
/** From the phone that takes the picture; its own light is the flash. */
const PHONE_LENS = lens([-12.4, 1.0, 0.15], [-9, 0.74, 0.15], 34);
const PHONE_LAMP = 34;

const HOOK: FilmShot = {
  id: 'hook-photo',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 3.2,
    stage: { cast: PALS, light: { fill: PHONE_LAMP } },
    said: [{ id: 'F2-30', t: 0.15 }],
    flash: 2.25,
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
      cast: [actor('gymbro', -1.5, -0.7, 0, { y: -1.15, clip: 'dance-party', face: 'cheeky' })],
      light: { fill: 16 },
    },
    said: [{ id: 'F2-26', t: 0.5 }],
    cuts: [
      {
        t: 0,
        from: lens([-1.75, -0.35, 3.4], [-1.45, -0.42, -0.7], 42),
        to: lens([-1.65, -0.4, 2.7], [-1.45, -0.4, -0.7], 38),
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
    flash: 2.4,
    beats: [
      /* A blink in the flash, and a kick nobody asked for. */
      { t: 2.2, cast: { billpayer: { face: 'sleepy' }, gymbro: { clip: 'dance-party' } } },
      { t: 2.6, cast: { boss: { face: 'suspicious', facing: 300 }, gymbro: { clip: null } } },
      { t: 2.7, cast: { billpayer: { face: 'deadpan' } } },
      { t: 4.8, cast: { gymbro: { face: 'sad' } } },
    ],
    cuts: [
      { t: 0, from: PHONE_LENS },
      { t: 2.7, from: lens([-11.3, 1.0, -0.6], [-9.2, 0.85, -0.15], 34) },
      { t: 4.9, from: lens([-11.7, 0.95, -1.1], [-9.75, 0.8, -0.62], 32) },
    ],
  }),
};

/* ------------------------------------------------------------- the street */

const STREET = 'play&debug=1&season=winter';
/** The pavement with its snow on, metres. */
const PAVE = 0.17;
/** Number 14's door, and the line the four stand on. */
const STEP = { x: -18.3, z: 18.75 } as const;
/** The top of the front door's lower step, where he sits, metres. */
const STEP_TOP = 0.31;

/** The game's own player, put down behind the lens: he is the Boss too. */
const away = (x: number, z: number): string => `spot=${String(x)},${String(z)},90`;

/** Three-quarter on to the door, low, the lit window at their backs. */
const KEY_LENS = lens([STEP.x + 3.1, 1.05, 22.3], [STEP.x + 0.15, 0.82, 17.9], 36);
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
        /* Under the pot, where a sensible household would keep a spare. */
        actor('billpayer', STEP.x + 1.55, STEP.z - 0.75, 205, {
          y: PAVE,
          clip: 'pick-up',
          face: 'sleepy',
        }),
        actor('boss', STEP.x + 0.1, STEP.z - 0.35, 25, {
          y: PAVE,
          clip: 'hands-hips',
          face: 'cheeky',
        }),
        /* The music stopped an hour ago. */
        actor('gymbro', STEP.x - 1.5, STEP.z + 0.75, 55, {
          y: PAVE,
          clip: 'dance-groove',
          face: 'deadpan',
        }),
        actor('freeloader', STEP.x + 0.75, 17.45, 20, { seat: STEP_TOP, face: 'sleepy' }),
      ],
      light: { fill: 14 },
    },
    said: [
      { id: 'F2-33', t: 0.2 },
      { id: 'F2-34', t: 2.95 },
      { id: 'F2-36', t: 4.55 },
      { id: 'F2-37', t: 6.75 },
    ],
    beats: [
      { t: 2.8, cast: { gymbro: { clip: null } } },
      { t: 4.4, cast: { boss: { clip: 'look-around', face: 'suspicious' } } },
      { t: 6.6, cast: { freeloader: { face: 'happy' } } },
      {
        t: 6.55,
        over: 0.4,
        cast: { boss: { facing: 95 }, billpayer: { clip: null, facing: 320, face: 'deadpan' } },
      },
    ],
    cuts: [
      { t: 0, from: KEY_LENS },
      { t: 2.85, from: speaker(STEP.x - 1.5, STEP.z + 0.75, 0.7) },
      { t: 4.4, from: KEY_LENS },
      { t: 6.65, from: lens([STEP.x + 1.5, 0.85, 19.9], [STEP.x + 0.7, 0.72, 17.6], 34) },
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
        actor(id, -26 - i * 1.4, 19.05, 90, { y: PAVE, face: 'sleepy' }),
      ),
    },
    walks: {
      boss: [-22.6, 19.05],
      billpayer: [-24.1, 19.05],
      gymbro: [-25.5, 19.05],
      freeloader: [-27.1, 19.05],
    },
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
        actor('boss', -87.95, ROPE_Z + 0.5, 290, { y: PAVE, clip: 'hands-hips', face: 'cheeky' }),
        actor('billpayer', -86.95, ROPE_Z + 0.95, 325, {
          y: PAVE,
          clip: 'pose-arms-folded',
          face: 'deadpan',
        }),
        actor('freeloader', -86.45, ROPE_Z + 0.25, 285, { y: PAVE, clip: 'wave', face: 'happy' }),
      ],
      light: { fill: 12 },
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
        to: lens([-82.6, 1.4, -27.8], [-87.6, 1.3, -33.4], 38),
      },
      { t: 2.95, from: lens([-88.4, 1.1, -29.9], [-86.95, 0.98, ROPE_Z + 0.95], 32) },
      { t: 4.45, from: lens([-89.9, 1.08, -30.7], [-87.95, 0.95, ROPE_Z + 0.5], 32) },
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

/** The way out: the four of them towards us along the pavement, the lit Row behind. */
const OUT: FilmShot = {
  id: 'row-out',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&${away(24, 18.75)}&hour=17.05`,
  ...staged({
    seconds: 3.2,
    stage: {
      cast: [
        actor('boss', -12.6, 19.0, 88, { y: PAVE, face: 'cheeky' }),
        actor('gymbro', -13.5, 19.75, 80, { y: PAVE, face: 'giggle' }),
        actor('freeloader', -13.9, 18.55, 94, { y: PAVE, face: 'happy' }),
        actor('billpayer', -15.3, 19.2, 90, { y: PAVE, face: 'deadpan' }),
      ],
    },
    walks: {
      boss: [-8.2, 19.0],
      gymbro: [-8.7, 19.7],
      freeloader: [-9.7, 18.6],
      billpayer: [-11.4, 19.2],
    },
    cuts: [
      {
        t: 0,
        from: lens([-4.4, 0.85, 19.9], [-14, 1.0, 19.1], 40),
        to: lens([-3.6, 0.85, 20.0], [-14, 1.0, 19.1], 40),
      },
    ],
  }),
};

/* ------------------------------------------------------------ the station */

/**
 * Platform 1: the last Copper Line train to Larkhill leaves at 00:30. The
 * platform is laid out as platform 3 is, twenty metres further over. The
 * second car's three doorways, one raccoon each.
 */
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
        actor('boss', DOORS[0], -51.7, 180, { face: 'gasp' }),
        actor('billpayer', DOORS[1], -51.75, 180, { face: 'deadpan' }),
        actor('freeloader', DOORS[2], -51.7, 180, { face: 'giggle' }),
        actor('gymbro', DOORS[1], -54.9, 0, { face: 'gasp' }),
      ],
    },
    said: [
      { id: 'F2-14', t: 0.4 },
      { id: 'F2-16', t: 2.85 },
    ],
    beats: [{ t: 5.9, cast: { gymbro: { face: 'sad', clip: null } } }],
    cuts: [
      { t: 0, from: lens([15.6, 1.15, -56.2], [13.75, 0.85, -51.9], 36) },
      {
        t: 2.7,
        from: lens([20.9, 1.12, -56.9], [19.75, 0.78, -52.6], 32),
        to: lens([20.7, 1.1, -56.4], [19.75, 0.8, -52.6], 30),
      },
      { t: 5.9, from: lens([18.3, 1.05, -53], [19.85, 0.95, -54.9], 34) },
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

/* ------------------------------------------------------------ the stall */

/** The coffee cart in front of the market hall: its keeper stands at 35, 18.85. */
const CART = { x: 35, z: 18.85 } as const;
const SAMPLE: FilmShot = {
  id: 'sample',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&${away(20, 18.75)}&hour=17.33`,
  ...staged({
    seconds: 6.3,
    stage: {
      cast: [
        actor('freeloader', CART.x - 0.5, CART.z + 2.1, 200, {
          y: PAVE,
          face: 'giggle',
          held: 'mug',
        }),
        actor('billpayer', CART.x + 0.45, CART.z + 2.3, 250, { y: PAVE, face: 'deadpan' }),
      ],
    },
    said: [
      { id: 'F2-05', t: 0.8 },
      { id: 'F2-07', t: 3.4 },
    ],
    beats: [{ t: 2.4, cast: { freeloader: { face: 'guilty' }, billpayer: { face: 'eye-roll' } } }],
    cuts: [
      {
        t: 0,
        from: lens([CART.x + 3.6, 1.3, CART.z + 5.2], [CART.x - 0.1, 0.95, CART.z + 1.6], 36),
        to: lens([CART.x + 2.9, 1.25, CART.z + 4.8], [CART.x - 0.1, 0.95, CART.z + 1.8], 34),
      },
      {
        t: 3.2,
        from: lens([CART.x - 0.9, 1.15, CART.z + 4.3], [CART.x + 0.45, 1.0, CART.z + 2.3], 32),
      },
    ],
  }),
};

/* ------------------------------------------------------ the friend's home */

const GLASS = 'set=flat&home=glasshouse&outside=winter';
const seated = (id: Parameters<typeof actor>[0], thing: string, seat: number): typeof OWL =>
  actor(id, 0, 0, 0, { on: { home: 'glasshouse', thing, seat } });

const AFTERS: FilmShot = {
  id: 'afters',
  stage: 'acted',
  page: 'stills.html',
  query: `${GLASS}&hour=2.5`,
  ...staged({
    seconds: 4.8,
    stage: {
      cast: [
        { ...seated('techbro', 'chair-woven-2', 0), face: 'giggle' },
        { ...seated('boss', 'sofa-long', 0), face: 'cheeky', clip: 'seated-talk' },
        { ...seated('billpayer', 'sofa-long', 1), face: 'giggle' },
        { ...seated('gymbro', 'chair-woven-1', 0), face: 'giggle' },
        { ...seated('freeloader', 'sofa-return', 0), face: 'giggle' },
      ],
    },
    cuts: [
      {
        t: 0,
        from: lens([5.2, 1.1, 1.5], [2.2, 0.62, 3.6], 44),
        to: lens([4.7, 1.0, 1.6], [2.3, 0.6, 3.5], 40),
      },
    ],
  }),
};

export const SHOTS: readonly FilmShot[] = [
  HOOK,
  PLAN,
  OUT,
  ROW,
  SAMPLE,
  ROPE,
  DANCE,
  PHOTO,
  UNREAD,
  TRAIN,
  MAP,
  AFTERS,
  WALK,
  KEY,
];
